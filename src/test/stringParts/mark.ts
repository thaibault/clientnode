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
import {identity} from '../../function'
import {findNormalizedMatchRange, mark} from '../../string'
import {testEach} from '../../test-helper'

testEach(
    'findNormalizedMatchRange',
    findNormalizedMatchRange,

    [null, '', ''],
    [null, 'hans', ''],
    [[1, 2], 'hans', 'a'],
    [[1, 3], 'hans', 'an'],
    [[0, 3], 'hans', 'han'],
    [[0, 4], 'hans', 'hans'],
    [[1, 4], 'hans', 'ans'],
    [[1, 4], 'hans hans', 'ans'],
    [
        [2, 5],
        ' hAns ',
        'ans',
        <T>(value: T): T => (value as string).toLowerCase() as T
    ],
    [
        [2, 8],
        'a straße b', 'strasse',
        <T>(value: T): T =>
            (value as string).replace(/ß/g, 'ss').toLowerCase() as T
    ],
    [
        [2, 9],
        'a strasse b',
        'strasse',
        <T>(value: T): T =>
            (value as string).replace(/ß/g, 'ss').toLowerCase() as T
    ],
    [
        [2, 9],
        'a strasse b',
        'straße',
        <T>(value: T): T =>
            (value as string).replace(/ß/g, 'ss').toLowerCase() as T
    ]
)
testEach(
    'mark',
    mark,

    ['', ''],
    ['', '', new RegExp('')],
    ['t<span class="tools-mark">e</span>st', 'test', 'e'],
    ['t<span class="tools-mark">e</span>st', 'test', new RegExp('e')],
    ['t<span class="tools-mark">es</span>t', 'test', 'es'],
    ['t<span class="tools-mark">es</span>t', 'test', new RegExp('es')],
    ['<span class="tools-mark">test</span>', 'test', 'test'],
    ['<span class="tools-mark">test</span>', 'test', /test/],
    [
        'h<span class="tools-mark">a</span>ns ' +
        '<span class="tools-mark">a</span>oom',
        'hans aoom',
        'a'
    ],
    [
        'h<span class="tools-mark">a</span>ns ' +
        '<span class="tools-mark">b</span>oom',
        'hans boom',
        /a|b/
    ],
    ['test', 'test', ''],
    ['test', 'test', 'tests'],
    ['', '', 'test'],
    [
        't<a>e</a>st',
        'test',
        'e',
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        't<a>e</a>st',
        'test',
        ['e'],
        {
            marker: '<a>{1}</a>',
            normalizer: identity
        }
    ],
    [
        't<a>e</a>st',
        'test',
        'E',
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        't<a>E</a>st',
        'tEst',
        'e',
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        '<a>t</a>es<a>T</a>',
        'tesT',
        't',
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        '<a>t - t</a>es<a>T - T</a>',
        'tesT',
        't',
        {
            marker: '<a>{1} - {1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        'test',
        'test',
        'E',
        {
            marker: '<a>{1}</a>',
            normalizer: identity
        }
    ],
    [
        '<span class="tools-mark">a</span>b<span class="tools-mark">c</span>d',
        'abcd',
        ['a', 'c']
    ],
    [
        '<span class="tools-mark">a</span><span class="tools-mark">a</span>b' +
        '<span class="tools-mark">c</span>d',
        'aabcd',
        ['a', 'c']
    ],
    [
        '<span class="tools-mark">a</span><span class="tools-mark">c</span>b' +
        '<span class="tools-mark">c</span><span class="tools-mark">d</span>',
        'acbcd',
        ['a', 'c', 'd']
    ],
    [
        'a <a>EBikes</a> <a>München</a>',
        'a EBikes München',
        ['ebikes', 'münchen'],
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T => String(value).toLowerCase() as T
        }
    ],
    [
        'a <a>E-Bikes</a> <a>München</a>',
        'a E-Bikes München',
        ['ebikes', 'münchen'],
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T =>
                String(value).toLowerCase().replace('-', '') as T
        }
    ],
    [
        'a <a>str.</a> <a>2</a>',
        'a str. 2',
        ['straße', '2'],
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T =>
                String(value)
                    .toLowerCase()
                    .replace('str.', 'strasse')
                    .replace('ß', 'ss') as T
        }
    ],
    [
        'EGO Movement Store <a>E-Bikes</a> <a>München</a>',
        'EGO Movement Store E-Bikes München',
        ['eBikes', 'München'],
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T =>
                String(value)
                    .toLowerCase()
                    .replace(/[-_]+/g, '')
                    .replace(/ß/g, 'ss')
                    .replace(/(^| )str\./g, '$1strasse')
                    .replace(/[& ]+/g, ' ') as T
        }
    ],
    [
        '<a>str.</a>A <a>strasse</a> B <a>straße</a> C <a>str.</a> D',
        'str.A strasse B straße C str. D',
        ['str.'],
        {
            marker: '<a>{1}</a>',
            normalizer: <T>(value: T): T =>
                String(value)
                    .toLowerCase()
                    .replace(/[-_]+/g, '')
                    .replace(/ß/g, 'ss')
                    .replace(/(^| )str\./g, '$1strasse')
                    .replace(/[& ]+/g, ' ') as T
        }
    ],
    [
        '<mark>test</mark> <a>link</a>',
        'test <a>link</a>',
        ['test'],
        {
            marker: '<mark>{1}</mark>',
            normalizer: identity
        }
    ],
    [
        'test <a><mark>link</mark></a>',
        'test <a>link</a>',
        ['link'],
        {
            marker: '<mark>{1}</mark>',
            normalizer: identity
        }
    ],
    [
        'test <a href="foo">link</a>',
        'test <a href="foo">link</a>',
        ['foo'],
        {
            marker: '<mark>{1}</mark>',
            normalizer: identity
        }
    ],
    [
        'test <a href="foo">a <mark>foo</mark> link</a>',
        'test <a href="foo">a foo link</a>',
        ['foo'],
        {
            marker: '<mark>{1}</mark>',
            normalizer: identity
        }
    ],
    [
        'test [a href="foo"]a [mark]foo[/mark] link[/a]',
        'test [a href="foo"]a foo link[/a]',
        ['foo'],
        {
            marker: '[mark]{1}[/mark]',
            normalizer: identity,
            skipTagDelimitedParts: ['[', ']']
        }
    ],
    [
        '<mark>foo</mark> <mark>foo</mark> <mark>foo</mark>',
        'foo foo foo',
        ['foo'],
        {
            marker: '<mark>{1}</mark>',
            normalizer: identity
        }
    ],
    [
        [
            '<mark>foo</mark>',
            ' ',
            '<mark>foo</mark>',
            ' ',
            '<mark>foo</mark>'
        ],
        'foo foo foo',
        ['foo'],
        {
            marker: (foundWord: string) => `<mark>${foundWord}</mark>`,
            normalizer: identity
        }
    ],
    [
        [],
        '',
        ['foo'],
        {
            marker: (foundWord: string) => `<a>${foundWord}</a>`,
            normalizer: identity
        }
    ],
    [
        ['<a>a</a>'],
        'a',
        ['a'],
        {
            marker: (foundWord: string) => `<a>${foundWord}</a>`,
            normalizer: identity
        }
    ],
    [
        ['a', {foundWord: 'b'}, 'a'],
        'aba',
        ['b'],
        {
            marker: (foundWord: string): {foundWord: string} => ({foundWord}),
            normalizer: identity
        }
    ],
    [
        ['a ', {foundWord: 'b'}, ' a'],
        'a b a',
        ['b'],
        {
            marker: (foundWord: string): {foundWord: string} => ({foundWord}),
            normalizer: identity
        }
    ]
)
