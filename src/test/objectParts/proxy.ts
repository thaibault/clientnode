// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
'use strict'
/* !
    region header
    Copyright Torben Sickert (info["~at~"]tsickert.com) 16.12.2012

    License
    -------

    This library written by Torben Sickert stands under a creative commons
    naming 4.0 international license.
    See https://creativecommons.org/licenses/by/4.0/deed.de
    endregion

    generic test boilerplate:

    test.each([[EXPECTED, ...PARAMETERS], ...])(
        '%p === FUNCTION(...%p)',
        (expected: ReturnType<FUNCTION>, ...parameters: Parameters<FUNCTION>) =>
            expect(FUNCTION(...parameters)).toStrictEqual(expected)
    )
*/
import type {PlainObject, ProxyType} from '../../type'

import {expect, test} from '@jest/globals'

import {NOOP} from '../../context'
import {isPlainObject} from '../../indicators'
import {
    addDynamicGetterAndSetter, getProxyHandler, unwrapProxy
} from '../../object'
import {testEach} from '../../test-helper'

test('addDynamicGetterAndSetter', (): void => {
    expect(addDynamicGetterAndSetter(null)).toStrictEqual(null)
    expect(addDynamicGetterAndSetter(true)).toStrictEqual(true)
    expect(addDynamicGetterAndSetter({a: 2})).toStrictEqual({a: 2})
    expect(addDynamicGetterAndSetter({}))
        .not.toHaveProperty('__target__')
    expect(
        (addDynamicGetterAndSetter(
            {}, (value: unknown): unknown => value
        ) as ProxyType).__target__
    ).toBeInstanceOf(Object)
    const mockup = {}
    expect(addDynamicGetterAndSetter(mockup)).toStrictEqual(mockup)
    expect(
        (addDynamicGetterAndSetter(
            mockup, (value: unknown): unknown => value
        ) as ProxyType).__target__
    ).toStrictEqual(mockup)
    expect(
        addDynamicGetterAndSetter(
            {a: 1}, (value: unknown): number => (value as number) + 2
        ).a
    ).toStrictEqual(3)
    expect(
        addDynamicGetterAndSetter(
            {a: {a: 1}},
            (value: unknown): number | PlainObject =>
                isPlainObject(value) ? value : (value as number) + 2
        ).a.a
    ).toStrictEqual(3)
    expect(
        addDynamicGetterAndSetter(
            {a: {a: [{a: 1}]}},
            (value: unknown): number | PlainObject =>
                isPlainObject(value) ? value : (value as number) + 2
        ).a.a[0].a
    ).toStrictEqual(3)
    expect(
        addDynamicGetterAndSetter(
            {a: {a: 1}},
            (value: unknown): number | PlainObject =>
                isPlainObject(value) ? value : (value as number) + 2,
            null,
            {has: 'hasOwnProperty'},
            false
        ).a.a
    ).toStrictEqual(1)
    expect(
        addDynamicGetterAndSetter(
            {a: 1},
            (value: unknown): number | PlainObject =>
                isPlainObject(value) ? value : (value as number) + 2,
            null,
            {has: 'hasOwnProperty'},
            false,
            []
        ).a
    ).toStrictEqual(1)
    expect(
        (addDynamicGetterAndSetter(
            {a: new Map([['a', 1]])},
            (value: unknown): number | PlainObject =>
                isPlainObject(value) ? value : (value as number) + 2,
            null,
            {delete: 'delete', get: 'get', set: 'set', has: 'has'},
            true,
            [Map]
        ).a as unknown as {a: number}).a
    ).toStrictEqual(3)
})
test('addDynamicGetterAndSetter with setter and revocation', (): void => {
    const target: {a: number, b?: number, method: () => number} =
        {a: 1, method: (): number => 5}
    const proxy = addDynamicGetterAndSetter(
        target,
        (value: unknown): unknown => value,
        (_name: string | symbol, value: unknown): unknown =>
            (value as number) * 2
    ) as ProxyType<typeof target>

    proxy.b = 3
    expect(target.b).toStrictEqual(6)
    expect(proxy.method()).toStrictEqual(5)
    expect(proxy.__target__).toBe(target)
    // NOTE: The revoke function returns the proxied object.
    const revoke = proxy.__revoke__ as unknown as () => unknown
    expect(revoke()).toBe(target)
    expect((): unknown => proxy.a).toThrow(TypeError)
})
test('addDynamicGetterAndSetter wraps set items deeply', (): void => {
    const item = {a: 1}
    const set = new Set([item])
    // NOTE: Only items get wrapped since no type to extend is given.
    const result = addDynamicGetterAndSetter(
        set, (value: unknown): unknown => value, null, {}, true, []
    ) as Set<ProxyType<typeof item>>

    expect(result).toBe(set)
    expect(set.size).toStrictEqual(1)
    const [wrapped] = Array.from(result)
    expect(wrapped).not.toBe(item)
    expect(wrapped.__target__).toBe(item)
})
test('getProxyHandler', () => {
    expect(isPlainObject(getProxyHandler({})))
        .toStrictEqual(true)
    expect(isPlainObject(getProxyHandler(new Map(), {get: 'get'})))
        .toStrictEqual(true)
})
test('getProxyHandler forwards to properties', (): void => {
    const target: PlainObject = {a: 1}
    const handler = getProxyHandler(target)

    expect(handler.get(target, 'a')).toStrictEqual(1)
    expect(handler.has(target, 'a')).toStrictEqual(true)
    expect(handler.set(target, 'b', 2)).toStrictEqual(true)
    expect(target.b).toStrictEqual(2)
    expect(handler.deleteProperty(target, 'a')).toStrictEqual(true)
    expect(target).toStrictEqual({b: 2})
})
test('getProxyHandler forwards to methods', (): void => {
    const target = new Map<string | symbol, unknown>([['a', 1]])
    const handler = getProxyHandler(target, {
        delete: 'delete', get: 'get', has: 'has', set: 'set'
    })

    expect(handler.get(target, 'a')).toStrictEqual(1)
    expect(handler.has(target, 'a')).toStrictEqual(true)
    expect(handler.has(target, 'b')).toStrictEqual(false)
    expect(handler.set(target, 'b', 2)).toBe(target)
    expect(target.get('b')).toStrictEqual(2)
    expect(handler.deleteProperty(target, 'a')).toStrictEqual(true)
    expect(Array.from(target.keys())).toStrictEqual(['b'])
})
testEach(
    'unwrapProxy',
    unwrapProxy,

    [{}, {}],
    [{a: 'a'}, {a: 'a'}],
    [{a: 'aa'}, {a: 'aa'}],
    [{a: 2}, {a: {__revoke__: NOOP, __target__: 2}}]
)
test('unwrapProxy', (): void => {
    const target = {a: 1}
    const wrapped = addDynamicGetterAndSetter(
        target, (value: unknown): unknown => value
    ) as ProxyType<typeof target>

    expect(unwrapProxy(wrapped)).toBe(target)

    const item = {a: 1}
    const outer = {item}
    const unwrapped = unwrapProxy(addDynamicGetterAndSetter(
        outer, (value: unknown): unknown => value
    ))
    expect(unwrapped).toBe(outer)
    expect(unwrapped.item).toBe(item)

    const nested = {
        list: [{__revoke__: NOOP, __target__: 1}],
        map: new Map([['a', {__revoke__: NOOP, __target__: 2}]]),
        set: new Set([{__revoke__: NOOP, __target__: 3}])
    }
    expect(unwrapProxy(nested)).toStrictEqual({
        list: [1], map: new Map([['a', 2]]), set: new Set([3])
    })

    const cyclic: PlainObject = {a: 1}
    cyclic.self = cyclic
    expect(unwrapProxy(cyclic)).toBe(cyclic)
})
