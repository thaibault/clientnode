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

import {represent, sort} from '../../object'
import {testEach} from '../../test-helper'

testEach(
    'represent',
    represent,

    ['""', ''],
    [
        `{
                a: "A",
                b: 123,
                c: null,
                d: [
                    "a",
                    1,
                    null
                ]
            }`.replace(/(\n) {12}/g, '$1'),
        {
            a: 'A',
            b: 123,
            c: null,
            d: ['a', 1, null]
        }
    ]
)
testEach(
    'sort',
    sort,

    [[], []],
    [[], {}],
    [[0], [1]],
    [[0, 1, 2], [1, 2, 3]],
    [[0, 1, 2], [3, 2, 1]],
    [[0, 1, 2], [2, 3, 1]],
    [['1', '2', '3'], {'1': 2, '2': 5, '3': 'a'}],
    [['-5', '1', '2'], {'2': 2, '1': 5, '-5': 'a'}],
    [['1', '2', '3'], {'3': 2, '2': 5, '1': 'a'}],
    [['a', 'b', 'c'], {a: 2, b: 5, c: 'a'}],
    [['a', 'b', 'c'], {c: 2, b: 5, a: 'a'}],
    [['b', 'c', 'z'], {b: 2, c: 5, z: 'a'}]
)
