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

import {VALUE_COPY_SYMBOL} from '../../constants'
import {copy} from '../../object'
import {testEach} from '../../test-helper'

testEach(
    'copy',
    copy,

    [21, 21],
    [0, 0],
    [0, 0, false, -1],
    [0, 0, false, 1],
    [0, 0, false, 10],
    [new Date(0), new Date(0)],
    [/a/, /a/],
    [{}, {}],
    [{}, {}, false, -1],
    [[], []],
    [new Map(), new Map()],
    [new Set(), new Set()],
    [{a: 2}, {a: 2}, false, 0],
    [{a: null}, {a: {a: 2}}, false, 0, null],
    [{a: {a: 2}}, {a: {a: 2}}, false, 0],
    [{a: {a: 2}}, {a: {a: 2}}, false, 1],
    [{a: {a: 2}}, {a: {a: 2}}, false, 2],
    [{a: [null]}, {a: [{a: 2}]}, false, 1, null],
    [{a: [{a: 2}]}, {a: [{a: 2}]}, false, 2],
    [{a: {a: 2}}, {a: {a: 2}}, false, 10],
    [new Map([['a', 2]]), new Map([['a', 2]]), false, 0],
    [
        new Map([['a', null]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        0,
        null
    ],
    [
        new Map([['a', new Map([['a', 2]])]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        0
    ],
    [
        new Map([['a', new Map([['a', 2]])]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        1
    ],
    [
        new Map([['a', new Map([['a', 2]])]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        2
    ],
    [
        new Map([['a', [null]]]),
        new Map([['a', [new Map([['a', 2]])]]]),
        false,
        1,
        null
    ],
    [
        new Map([['a', [new Map([['a', 2]])]]]),
        new Map([['a', [new Map([['a', 2]])]]]),
        false,
        2
    ],
    [
        new Map([['a', new Map([['a', 2]])]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        10
    ],
    [
        new Map([['a', new Map([['a', 2]])]]),
        new Map([['a', new Map([['a', 2]])]]),
        false,
        10
    ],
    [new Set(['a', 2]), new Set(['a', 2]), false, 0],
    [new Set([null, null]), new Set(['a', new Set(['a', 2])]), false, 0, null],
    [
        new Set(['a', new Set([null, null])]),
        new Set(['a', new Set(['a', 2])]),
        false,
        1,
        null
    ],
    [
        new Set(['a', new Set(['a', 2])]),
        new Set(['a', new Set(['a', 2])]),
        false,
        1
    ],
    [
        new Set(['a', new Set(['a', 2])]),
        new Set(['a', new Set(['a', 2])]),
        false,
        2
    ],
    [
        new Set(['a', [null]]),
        new Set(['a', [new Set(['a', 2])]]),
        false,
        1,
        null
    ],
    [
        new Set(['a', [new Set(['a', 2])]]),
        new Set(['a', [new Set(['a', 2])]]),
        false,
        2
    ],
    [
        new Set(['a', new Set(['a', 2])]),
        new Set(['a', new Set(['a', 2])]),
        false,
        10
    ],
    [
        new Set(['a', new Set(['a', 2])]),
        new Set(['a', new Set(['a', 2])]),
        false,
        10
    ],
    [{VALUE_COPY_SYMBOL}, {VALUE_COPY_SYMBOL}]
)
