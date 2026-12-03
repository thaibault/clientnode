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
test('getProxyHandler', () => {
    expect(isPlainObject(getProxyHandler({})))
        .toStrictEqual(true)
    expect(isPlainObject(getProxyHandler(new Map(), {get: 'get'})))
        .toStrictEqual(true)
})
testEach(
    'unwrapProxy',
    unwrapProxy,

    [{}, {}],
    [{a: 'a'}, {a: 'a'}],
    [{a: 'aa'}, {a: 'aa'}],
    [{a: 2}, {a: {__revoke__: NOOP, __target__: 2}}]
)
