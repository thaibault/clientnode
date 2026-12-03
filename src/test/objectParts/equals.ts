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
import type {FirstParameter, SecondParameter} from '../../type'

import {expect, test} from '@jest/globals'

import {NOOP} from '../../context'
import {determineType, equals} from '../../object'
import {
    testEach,
    testEachAgainstSameExpectation,
    testEachResolvedPromise,
    testEachResolvedPromiseAgainstSameExpectation
} from '../../test-helper'

declare const TARGET_TECHNOLOGY: string

const now = new Date()

test('determineType', () => {
    expect(determineType()).toStrictEqual('undefined')
})
testEach(
    'determineType',
    determineType,

    ['undefined', undefined],
    ['undefined', ({} as {notDefined: undefined}).notDefined],
    ['null', null],
    ['boolean', true],
    ['boolean', new Boolean()],
    ['number', 3],
    ['number', new Number(3)],
    ['string', ''],
    ['string', new String('')],
    ['string', 'test'],
    ['string', new String('test')],
    ['function', function(): void {
        // Do nothing.
    }],
    ['function', NOOP],
    ['array', []],
    /*
        eslint-disable
        @typescript-eslint/no-array-constructor,no-array-constructor
    */
    ['array', new Array()],
    /*
        eslint-enable
        @typescript-eslint/no-array-constructor,no-array-constructor
    */
    ['date', now],
    ['error', new Error()],
    ['map', new Map()],
    ['set', new Set()],
    ['regexp', /test/]
)
testEachAgainstSameExpectation(
    'equals',
    equals,
    true,

    [1, 1],
    [now, now],
    [new Date(1995, 11, 17), new Date(1995, 11, 17)],
    [/a/, /a/],
    [{a: 2}, {a: 2}],
    [{a: 2, b: 3}, {a: 2, b: 3}],
    [[1, 2, 3], [1, 2, 3]],
    [[], []],
    [{}, {}],
    [new Map(), new Map()],
    [new Set(), new Set()],
    [[1, 2, 3, {a: 2}], [1, 2, 3, {a: 2}]],
    [[1, 2, 3, new Map([['a', 2]])], [1, 2, 3, new Map([['a', 2]])]],
    [[1, 2, 3, new Set(['a', 2])], [1, 2, 3, new Set(['a', 2])]],
    [[1, 2, 3, [1, 2]], [1, 2, 3, [1, 2]]],
    [[{a: 1}], [{a: 1}]],
    [[{a: 1, b: 1}], [{a: 1}], {properties: []}],
    [[{a: 1, b: 1}], [{a: 1}], {properties: ['a']}],
    [2, 2, {deep: 0}],
    [[{a: 1, b: 1}], [{a: 1}], {deep: 0}],
    [[{a: 1}, {b: 1}], [{a: 1}, {b: 1}], {deep: 1}],
    [[{a: {b: 1}}, {b: 1}], [{a: 1}, {b: 1}], {deep: 1}],
    [[{a: {b: 1}}, {b: 1}], [{a: {b: 1}}, {b: 1}], {deep: 2}],
    [[{a: {b: {c: 1}}}, {b: 1}], [{a: {b: 1}}, {b: 1}], {deep: 2}],
    [
        [{a: {b: {c: 1}}}, {b: 1}],
        [{a: {b: 1}}, {b: 1}],
        {deep: 3, properties: ['b']}
    ],
    [NOOP, NOOP],
    [NOOP, NOOP, {ignoreFunctions: false}]
)
if (TARGET_TECHNOLOGY === 'node')
    test('equals', () => {
        expect(equals(
            Buffer.from('a'),
            Buffer.from('a'),
            {compareBlobs: true, properties: []}
        )).toStrictEqual(true)
    })
else {
    testEachResolvedPromiseAgainstSameExpectation(
        'equals',
        equals,
        true,

        ...([
            [
                new Blob(['a'], {type: 'text/plain'}),
                new Blob(['a'], {type: 'text/plain'})
            ],
            [
                [new Blob(['a'], {type: 'text/plain'})],
                [new Blob(['a'], {type: 'text/plain'})]
            ],
            [
                {a: new Blob(['a'], {type: 'text/plain'})},
                {a: new Blob(['a'], {type: 'text/plain'})}
            ],
            [
                new Map([['a', new Blob(['a'], {type: 'text/plain'})]]),
                new Map([['a', new Blob(['a'], {type: 'text/plain'})]])
            ],
            [
                new Set([new Blob(['a'], {type: 'text/plain'})]),
                new Set([new Blob(['a'], {type: 'text/plain'})])
            ],
            [
                {
                    a: new Set([[new Map([['a', new Blob(['a'], {
                        type: 'text/plain'
                    })]])]]),
                    b: 2
                },
                {
                    a: new Set([[new Map([['a', new Blob(['a'], {
                        type: 'text/plain'
                    })]])]]),
                    b: 2
                }
            ]
        ] as Array<[
            FirstParameter<typeof equals>,
            SecondParameter<typeof equals>
        ]>).map((parameters: [
                FirstParameter<typeof equals>,
                SecondParameter<typeof equals>
            ]): Parameters<typeof equals> =>
                parameters.concat({compareBlobs: true}) as
                    Parameters<typeof equals>
        )
    )
    testEachResolvedPromiseAgainstSameExpectation(
        'equals',
        equals,
        false,

        ...([
            [
                new Blob(['a'], {type: 'text/plain'}),
                new Blob(['b'], {type: 'text/plain'})
            ],
            [
                [new Blob(['a'], {type: 'text/plain'})],
                [new Blob(['b'], {type: 'text/plain'})]
            ],
            [
                {a: new Blob(['a'], {type: 'text/plain'})},
                {a: new Blob(['b'], {type: 'text/plain'})}
            ],
            [
                new Map([['a', new Blob(['a'], {type: 'text/plain'})]]),
                new Map([['a', new Blob(['b'], {type: 'text/plain'})]])
            ],
            [
                new Set([new Blob(['a'], {type: 'text/plain'})]),
                new Set([new Blob(['b'], {type: 'text/plain'})])
            ],
            [
                {
                    a: new Set([[new Map([[
                        'a', new Blob(['a'], {type: 'text/plain'})
                    ]])]]),
                    b: 2
                },
                {
                    a: new Set([[new Map([['a', new Blob(['b'], {
                        type: 'text/plain'
                    })]])]]),
                    b: 2
                }
            ]
        ] as Array<[
            FirstParameter<typeof equals>,
            SecondParameter<typeof equals>
        ]>).map((parameter: [
                FirstParameter<typeof equals>,
                SecondParameter<typeof equals>
            ]): Parameters<typeof equals> =>
                parameter.concat({compareBlobs: true}) as
                    Parameters<typeof equals>
        )
    )
    testEachResolvedPromise(
        'equals',
        equals,

        [
            '>>> Blob("data:text/plain;base64,YQ==") !== ' +
            'Blob("data:text/plain;base64,Yg==")',
            new Blob(['a'], {type: 'text/plain'}),
            new Blob(['b'], {type: 'text/plain'}),
            {compareBlobs: true, returnReasonIfNotEqual: true}
        ],
        [
            'a[1].a.get(1) >>> Blob("data:text/plain;base64,YQ==") !== ' +
            'Blob("data:text/plain;base64,Yg==")',
            {
                a: [
                    1,
                    {a: new Map(
                        [[1, new Blob(['a'], {type: 'text/plain'})]]
                    )}
                ]
            },
            {
                a: [
                    1,
                    {a: new Map(
                        [[1, new Blob(['b'], {type: 'text/plain'})]]
                    )}
                ]
            },
            {compareBlobs: true, returnReasonIfNotEqual: true}
        ]
    )
}
testEachAgainstSameExpectation(
    'equals',
    equals,
    false,

    [[{a: {b: 1}}, {b: 1}], [{a: 1}, {b: 1}], {deep: 2}],
    [[{a: {b: {c: 1}}}, {b: 1}], [{a: {b: 1}}, {b: 1}], {deep: 3}],
    [new Date(1995, 11, 17), new Date(1995, 11, 16)],
    [/a/i, /a/],
    [1, 2],
    [{a: 2, b: 3}, {a: 2}],
    [[1, 2, 3, 4], [1, 2, 3, 5]],
    [[1, 2, 3, 4], [1, 2, 3]],
    [[1, 2, 3, {a: 2}], [1, 2, 3, {b: 2}]],
    [[1, 2, 3, new Map([['a', 2]])], [1, 2, 3, new Map([['b', 2]])]],
    [[1, 2, 3, new Set(['a', 2])], [1, 2, 3, new Set(['b', 2])]],
    [[1, 2, 3, [1, 2]], [1, 2, 3, [1, 2, 3]]],
    [[1, 2, 3, [1, 2, 3]], [1, 2, 3, [1, 2]]],
    [[1, 2, 3, [1, 2, 3]], [1, 2, 3, [1, 2, {}]]],
    [[{a: 1, b: 1}], [{a: 1}]],
    [[{a: 1, b: 1}], [{a: 1}], {properties: ['a', 'b']}],
    [1, 2, {deep: 0}],
    [[{a: 1}, {b: 1}], [{a: 1}], {deep: 1}],
    [
        NOOP,
        () => {
            // Do nothing.
        },
        {deep: -1, ignoreFunctions: false, properties: []}
    ]
)
testEach(
    'equals',
    equals,

    ['>>> 1 !== 2', 1, 2, {returnReasonIfNotEqual: true}],
    ['a >>> 1 !== 2', {a: 1}, {a: 2}, {returnReasonIfNotEqual: true}],
    [
        'a[1] >>> 2 !== 1',
        {a: [1, 2]},
        {a: [1, 1]},
        {returnReasonIfNotEqual: true}
    ],
    [
        'a[1].a >>> 2 !== 1',
        {a: [1, {a: 2}]},
        {a: [1, {a: 1}]},
        {returnReasonIfNotEqual: true}
    ],
    [
        'a[1].a >>> {-> 2 not found}',
        {a: [1, {a: new Set([2])}]},
        {a: [1, {a: new Set([1])}]},
        {returnReasonIfNotEqual: true}
    ],
    [
        'a[1].a.get(1) >>> 1 !== 2',
        {a: [1, {a: new Map([[1, 1]])}]},
        {a: [1, {a: new Map([[1, 2]])}]},
        {returnReasonIfNotEqual: true}
    ]
)
test('equals collection reasons', (): void => {
    const options = {returnReasonIfNotEqual: true}

    expect(equals(new Map([['a', 1]]), new Map(), options))
        .toStrictEqual('>>> "a" -> 1 !== EmptyMap')
    expect(equals(new Set([1]), new Set(), options))
        .toStrictEqual('>>> {\n    1\n} !== EmptySet')
    expect(equals(new Map([['a', 1]]), new Map([['a', 1]]), options))
        .toStrictEqual(true)
    expect(equals(new Set([1]), new Set([1]), options)).toStrictEqual(true)
})
// NOTE: Reading blobs needs a "FileReader" (provided by jsdom).
if (typeof FileReader !== 'undefined')
    test('equals blobs', async (): Promise<void> => {
        const options = {compareBlobs: true, returnReasonIfNotEqual: true}

        expect(await equals(new Blob(['a']), new Blob(['a']), options))
            .toStrictEqual(true)
        expect(await equals(new Blob(['a']), new Blob(['b']), options))
            .toMatch(/^>>> Blob\(/)
        expect(await equals(
            new Blob(['a']), new Blob(['b']), {compareBlobs: true}
        )).toStrictEqual(false)
    })
if (typeof FileReader !== 'undefined')
    test('equals nested blobs', async (): Promise<void> => {
        const options = {compareBlobs: true}
        const first = new Blob(['a'])
        const second = new Blob(['b'])

        for (const [expected, firstValue, secondValue] of [
            [true, [first], [new Blob(['a'])]],
            [false, [first], [second]],
            [true, {a: first}, {a: new Blob(['a'])}],
            [false, {a: first}, {a: second}],
            [false, new Map([['a', first]]), new Map([['a', second]])],
            [true, new Set([first]), new Set([new Blob(['a'])])],
            [false, new Set([first]), new Set([second])]
        ] as const)
            expect(await equals(firstValue, secondValue, options))
                .toStrictEqual(expected)

        expect(await equals(
            {a: [first]},
            {a: [second]},
            {...options, returnReasonIfNotEqual: true}
        )).toMatch(/^a\[0\] >>> Blob\(/)
    })
test('equals compares all keys besides excluded ones', (): void => {
    expect(equals({_a: 1, b: 1}, {_a: 2, b: 1}, {exceptionPrefixes: ['_']}))
        .toStrictEqual(true)
    expect(equals({_a: 1, b: 1}, {_a: 2, b: 2}, {exceptionPrefixes: ['_']}))
        .toStrictEqual(false)
    expect(equals({a: 1, b: 1}, {a: 2, b: 1}, {properties: ['b']}))
        .toStrictEqual(true)
    expect(equals({a: 1, b: 1}, {a: 1, b: 2}, {properties: ['b']}))
        .toStrictEqual(false)
})

