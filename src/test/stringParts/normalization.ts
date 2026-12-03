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
    normalizeDomNodeSelector,
    normalizePhoneNumber,
    normalizeZipCode,
    representPhoneNumber,
    sliceAllExceptNumberAndLastSeparator
} from '../../string'
import {testEach} from '../../test-helper'

testEach(
    'normalizeDomNodeSelector',
    normalizeDomNodeSelector,

    ['body div', 'div', 'body'],
    ['body div p', 'div p', 'body'],
    ['body div', 'body div', 'body'],
    ['body div p', 'body div p', 'body'],
    ['body', '', 'body']
)
testEach(
    'normalizeDomNodeSelector',
    normalizeDomNodeSelector,

    ['', ''],
    ['div', 'div'],
    ['div, p', 'div, p']
)
testEach(
    'normalizePhoneNumber',
    normalizePhoneNumber,

    ['0', '0'],
    ['0', ' 0  '],
    ['0', 0],
    ['12345', 12345],
    ['0049172002123', '+49 172 (0) / 0212 - 3'],
    ['', 'no entry', true],
    ['', 'no entry', false],
    ['', '', false],
    ['0', '0', false],
    ['0', ' 0  ', false],
    ['0', 0, false],
    ['12345', 12345, false],
    ['0049-176-1234-56', '+49 (0) 176-12 34-56', false],
    ['0049-176-123456', '+49(0)176 12-34 56', false],
    ['0049-176-123456', '+49 176 12 34 56', false],
    ['0049-176-123456', '+49-176-12 34 56', false],
    ['0172-12555433', '0172/12555433', false],
    ['0176-123456', '0176 12 34 56', false],
    ['01761-23456', '01761 234 56', false],
    ['0049-178-123456', '+49 (178) 12 34 56', false],
    ['0049-178-123456', '+49(178)123456', false],
    ['0049-178-12345-6', '+49(178)12345-6', false],
    ['0049-178-12345-6', '+49 (178) 123 45-6', false],
    ['06132-77-0', '06132-77-0', false],
    ['06132-77-0', '06132-77-0 ', false],
    ['06132-770', '06132-77-0a', false],
    ['06132-770', '06132-77-0a ', false],
    ['06132-770', '  06132-77-0a ', false],
    ['06132-770', '  061 32-77-0a ', false],
    ['06132-77-0', '  061 32-77-0 ', false],
    ['0061-32-77-0', '  0061 32-77-0 ', false],
    ['0061-32-77-0', '  +61 32-77-0 ', false],
    ['05661-711677', '05661-711677', false],
    ['0174-5661677', '0174/5661677', false],
    ['0049-123-4567890', '+49 (0) 123 / 456 78 90', false],
    ['0049-123-4567890', '+49 (123) 456 78 90', false],
    ['0049-123-4567890', ' +49 (123) 456 78 90 ', false],
    ['0291-1234', '02 91 / 12 34', false],
    ['01234567890', '01234567890', false],
    ['01234-5678-90', '01234/5678-90 od. 11', false],
    ['01234567890', '01234/5678-90 od. 11', true],
    ['0671-12345', '0671/12345 o.543210', false],
    ['067112345', '0671/12345 o.543210', true]
)
testEach(
    'normalizeZipCode',
    normalizeZipCode,

    ['0', '0'],
    ['0', ' 0  '],
    ['0', 0],
    ['12345', 12345],
    ['', 'abc'],
    ['12345', '1B23A45'],
    ['12345', ' 1B23A45 '],
    ['D-12345', 'D-1B23A45 '],
    ['L-12345', 'L-12345'],
    ['L-12345', 'xL-1a2b3c4d5e']
)
testEach(
    'representPhoneNumber',
    representPhoneNumber,

    ['0', '0'],
    ['+49 (0) 172 / 123 21-1', '0172-12321-1'],
    ['+49 (0) 172 / 12 32 11', '0172-123211'],
    ['+49 (0) 172 / 123 21 11', '0172-1232111'],
    ['', undefined],
    ['', null],
    ['', false],
    ['', true],
    ['', ''],
    ['', ' ']
)
testEach(
    'sliceAllExceptNumberAndLastSeparator',
    sliceAllExceptNumberAndLastSeparator,

    ['1234-56', '12-34-56'],
    ['123456', '12 34 56'],
    ['123456', '123456']
)
