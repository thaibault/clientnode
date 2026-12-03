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
import {globalContext} from '../../context'
import {
    compressStyleValue,
    decodeHTMLEntities,
    fixKnownEncodingErrors,
    format,
    getEditDistance,
    limit
} from '../../string'
import {testEach} from '../../test-helper'

testEach(
    'compressStyleValue',
    compressStyleValue,

    ['', ''],
    ['border:1px solid red', ' border: 1px  solid red;'],
    ['border:1px solid red', 'border : 1px solid red '],
    ['border:1px solid red', 'border : 1px  solid red ;'],
    ['border:1px solid red', 'border : 1px  solid red   ; '],
    ['height:1px;width:2px', 'height: 1px ; width:2px ; '],
    ['height:1px;width:2px', ';;height: 1px ; width:2px ; ;'],
    ['height:1px;width:2px', ' ;;height: 1px ; width:2px ; ;'],
    ['height:1px;width:2px', ';height: 1px ; width:2px ; ']
)
testEach(
    'decodeHTMLEntities',
    decodeHTMLEntities,

    [globalContext.document ? '' : null, ''],
    [globalContext.document ? '<div></div>' : null, '<div></div>'],
    [globalContext.document ? '<div>&</div>' : null, '<div>&amp;</div>'],
    [
        globalContext.document ? '<div>&äÄüÜöÖ</div>' : null,
        '<div>&amp;&auml;&Auml;&uuml;&Uuml;&ouml;&Ouml;</div>'
    ]
)
testEach(
    'fixKnownEncodingErrors',
    fixKnownEncodingErrors,

    ['', ''],
    ['a', 'a'],
    ['-', '\x96'],
    ['a-a', 'a\x96a']
)
testEach(
    'format',
    format,

    ['test', '{1}', 'test'],
    ['', '', 'test'],
    ['{1}', '{1}'],
    ['1 test 2 - 2', '{1} test {2} - {2}', 1, 2]
)
testEach(
    'getEditDistance',
    getEditDistance,

    [0, '', ''],
    [0, 'h', 'h'],
    [0, 'hans', 'hans'],
    [1, 'hans', 'hansa'],
    [1, 'hansa', 'hans'],
    [1, 'hans', 'hbns'],
    [1, 'hbns', 'hans'],
    [2, 'hbbs', 'hans'],
    [4, 'beer', 'hans']
)
testEach(
    'limit',
    limit,

    ['', ''],
    ['test', 'test'],
    ['test ', 'test '],
    ['12345...', '123456789excess', 8],
    ['1...', '123456789excess', 4]
)
