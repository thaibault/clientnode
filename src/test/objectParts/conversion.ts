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
import type {PlainObject} from '../../type'

import {expect, test} from '@jest/globals'

import {
    convertCircularObjectToJSON,
    convertMapToPlainObject,
    convertPlainObjectToMap,
    convertSubstringInPlainObject,
    removeKeyPrefixes
} from '../../object'
import {testEach} from '../../test-helper'

test('convertCircularObjectToJSON', (): void => {
    const object: {a: PlainObject, b?: PlainObject} = {a: {}}
    object.b = object.a

    expect(convertCircularObjectToJSON(object))
        .toStrictEqual('{"a":{},"b":{}}')
})
test('convertCircularObjectToJSON', () => {
    const object: {a?: PlainObject} = {}
    const subObject: {a: PlainObject} = {a: object}
    object.a = subObject

    expect(convertCircularObjectToJSON(object))
        .toStrictEqual('{"a":{"a":"__circularReference__"}}')
})
test('convertCircularObjectToJSON', () => {
    const rootObject: Array<{a: unknown}> = []
    const subObject: {a: typeof rootObject} = {a: rootObject}
    rootObject.push(subObject)

    expect(convertCircularObjectToJSON(rootObject))
        .toStrictEqual('[{"a":"__circularReference__"}]')
})
testEach(
    'convertCircularObjectToJSON',
    convertCircularObjectToJSON,

    ['null', null],
    [undefined, undefined],
    ['5', 5],
    ['[]', []],
    ['[5]', [5]],
    ['["a"]', ['a']],
    ['["a",{"a":[]}]', ['a', {a: []}]],
    ['"A"', 'A'],
    ['{}', {}],
    ['{"a":null}', {a: null}],
    ['{"a":{"a":2}}', {a: {a: 2}}],
    ['{"a":{"a":null}}', {a: {a: Infinity}}]
)
testEach(
    'convertMapToPlainObject',
    convertMapToPlainObject,

    [null, null],
    [true, true],
    [0, 0],
    [2, 2],
    ['a', 'a'],
    [{}, new Map()],
    [[{}], [new Map()]],
    [[new Map()], [new Map()], false],
    [[{a: 2, '2': 2}], [new Map<string, number>([['a', 2], ['2', 2]])]],
    [
        [[{a: {}, '2': 2}]],
        [[new Map<string, Map<string, string> | number>(
            [['a', new Map()], ['2', 2]]
        )]]
    ],
    [
        [[{a: {a: 2}, '2': 2}]],
        [[new Map<string, Map<string, number> | number>(
            [['a', new Map([['a', 2]])], ['2', 2]]
        )]]
    ]
)
testEach(
    'convertPlainObjectToMap',
    convertPlainObjectToMap,

    [null, null],
    [true, true],
    [0, 0],
    [2, 2],
    ['a', 'a'],
    [new Map(), {}],
    [[new Map()], [{}]],
    [[{}], [{}], false],
    [
        [new Map<string, Map<string, string> | number>(
            [['a', new Map()], ['b', 2]]
        )],
        [{a: {}, b: 2}]
    ],
    [
        [new Map<string, Map<string, string> | number>(
            [['a', new Map()], ['b', 2]]
        )],
        [{b: 2, a: {}}]
    ],
    [
        [new Map<string, Map<string, string> | number>(
            [['a', new Map()], ['b', 2]]
        )],
        [{b: 2, a: new Map()}]
    ],
    [
        [new Map<string, [Map<string, string>] | number>(
            [['a', [new Map()]], ['b', 2]]
        )],
        [{b: 2, a: [{}]}]
    ],
    [
        [new Map<string, Set<Map<string, string>> | number>(
            [['a', new Set([new Map()])], ['b', 2]]
        )],
        [{b: 2, a: new Set([{}])}]
    ]
)
testEach(
    'convertSubstringInPlainObject',
    convertSubstringInPlainObject,

    [{}, {}, /a/, ''],
    [{a: 'b'}, {a: 'a'}, /a/, 'b'],
    [{a: 'ba'}, {a: 'aa'}, /a/, 'b'],
    [{a: 'bb'}, {a: 'aa'}, /a/g, 'b'],
    [{a: {a: 'bb'}}, {a: {a: 'aa'}}, /a/g, 'b']
)
testEach(
    'removeKeyPrefixes',
    removeKeyPrefixes,

    [{}, {}, []],
    [new Set(), new Set(), '#'],
    [new Map(), new Map(), []],
    [5, 5, []],
    ['a', 'a', []],
    [[], [], []],
    [{b: 3}, {a: 2, b: 3}, ['a']],
    [{b: 3}, {a: 2, a0: 2, b: 3}, ['a']],
    [
        new Map([['3', []]]),
        new Map<string, [string] | number>(
            [['3', ['a:to remove']], ['a', 3]]
        ),
        'a'
    ],
    [
        [{a: ['value']}],
        [{a: ['#:comment', 'value', '#: remove']}],
        '#'
    ],
    [
        [{a: new Set(['value'])}],
        [{a: new Set(['#:comment', 'value', '#: remove'])}],
        '#'
    ],
    [
        [{a: new Map([['key', 'value']])}],
        [{a: new Map([
            ['#', 'comment'], ['key', 'value'], ['#', 'remove']
        ])}],
        '#'
    ]
)
