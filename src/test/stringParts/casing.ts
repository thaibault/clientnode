// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
'use strict'
/* !
    region header
    [Project page](https://tsickert.com/clientnode)

    Copyright Torben Sickert (info["~at~"]tsickert.com) 16.12.2012

    License
    -------

    This library written by Torben Sickert stands under a creative commons
    naming 4.0 international license.
    See https://creativecommons.org/licenses/by/4.0/deed.de
    endregion
*/
import {
    camelCaseToDelimited,
    capitalize,
    delimitedToCamelCase,
    escapeRegularExpressions,
    lowerCase,
    maskForRegularExpression
} from '../../string'
import {testEach} from '../../test-helper'

testEach(
    'camelCaseToDelimited',
    camelCaseToDelimited,

    ['hans-peter', 'hansPeter'],
    ['hans|peter', 'hansPeter', '|'],
    ['', ''],
    ['h', 'h'],
    ['hp', 'hP', ''],
    ['hans-peter', 'hansPeter'],
    ['hans-peter', 'hans-peter'],
    ['hans_peter', 'hansPeter', '_'],
    ['hans+peter', 'hansPeter', '+'],
    ['hans', 'Hans'],
    ['hans-api-url', 'hansAPIURL', '-', ['api', 'url']],
    ['hans-peter', 'hansPeter', '-', []]
)
testEach(
    'capitalize',
    capitalize,

    ['HansPeter', 'hansPeter'],
    ['', ''],
    ['A', 'a'],
    ['A', 'A'],
    ['AA', 'AA'],
    ['Aa', 'Aa'],
    ['Aa', 'aa']
)
testEach(
    'delimitedToCamelCase',
    delimitedToCamelCase,

    ['hansPeter', 'hans-peter'],
    ['hansPeter', 'hans|peter', '|'],
    ['', ''],
    ['h', 'h'],
    ['hansPeter', 'hans-peter'],
    ['hans-Peter', 'hans--peter'],
    ['HansPeter', 'Hans-Peter'],
    ['-HansPeter', '-Hans-Peter'],
    ['-', '-'],
    ['hans-peter', 'hans-peter', '_'],
    ['hansPeter', 'hans_peter', '_'],
    ['hansID', 'hans_id', '_'],
    ['urlHANSId', 'url_hans_id', '_', ['hans']],
    ['urlHans1', 'url_hans_1', '_'],
    ['hansUrl1', 'hansUrl1', '-', ['url'], true],
    ['hansURL', 'hans-url', '-', ['url'], true],
    ['hansUrl', 'hans-Url', '-', ['url'], true],
    ['hansURL', 'hans-Url', '-', ['url'], false],
    ['hansUrl', 'hans-Url', '-', [], false],
    ['hansUrl', 'hans--Url', '-', [], false, true]
)
testEach(
    'escapeRegularExpressions',
    escapeRegularExpressions,

    ['', ''],
    [`that's no regex: \\.\\*\\$`, `that's no regex: .*$`],
    [
        '\\-\\\\\\[\\]\\(\\)\\^\\$\\*\\+\\.}\\-',
        '-\\[]()^$*+.}-',
        ['}']
    ],
    [
        '\\-\\\\[]()^$*+.{\\}\\-',
        '-\\[]()^$*+.{}-',
        ['[', ']', '(', ')', '^', '$', '*', '+', '.', '{']
    ],
    ['\\-', '-', ['\\']],
    ['\\\\', '\\'],
    ['a\\\\b', 'a\\b'],
    ['a\\b', 'a\\b', ['\\']]
)
///// endregion
//// endregion
testEach(
    'lowerCase',
    lowerCase,

    ['hansPeter', 'HansPeter'],
    ['', ''],
    ['a', 'A'],
    ['a', 'a'],
    ['aa', 'aa'],
    ['aa', 'Aa'],
    ['aA', 'aA']
)
testEach(
    'maskForRegularExpression',
    maskForRegularExpression,

    [`that's no regex: \\.\\*\\$`, `that's no regex: .*$`],
    ['', ''],
    ['\\-\\[\\]\\(\\)\\^\\$\\*\\+\\.\\}\\-\\\\', '-[]()^$*+.}-\\'],
    ['\\-', '-']
)
