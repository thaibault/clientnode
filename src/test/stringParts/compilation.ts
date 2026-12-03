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
import type {EvaluationResult, FirstParameter, Mapping} from '../../type'

import {expect, test} from '@jest/globals'

import {
    compile,
    convertToValidVariableName,
    evaluate,
    evaluateOrThrowError,
    parseEncodedObject,
    POLYFILL_TEMPLATE_STRINGS
} from '../../string'
import {testEach} from '../../test-helper'

declare const TARGET_TECHNOLOGY: string

test.each([
    ['function', 'null', {scope: []}],
    ['function', 'null', {scope: {}}],
    ['function', '5 === 3', {scope: {name: 2}}],
    ['function', '5 === 3', {scope: ['name']}],
    ['function', '', {scope: []}]
])(
    `'%s' === typeof compile('%s', %p).templateFunction`,
    (expected: string, ...parameters: Parameters<typeof compile>) => {
        expect(typeof compile(...parameters).templateFunction)
            .toStrictEqual(expected)
    }
)
//// region compile / evaluation
///// region compile
/*
test.each([

    ['string', '= null', []],
    ['string', '{', {}],
    ['object', '', {}]
])(
    `'%s' === typeof compile('%s', %p).error`,
    (expected: string, ...parameters: Parameters<typeof compile>) =>
        expect<string>(typeof compile(...parameters).error)
            .toStrictEqual(expected)
)
test.each([
    [
        `
            function anonymous(
            ) {
            return null
            }
        `,
        'null'
    ],
    [
        `
            function anonymous(
            ) {
            return \`test \${test} value\`
            }
        `,
        '`test ${test} value`'
    ],
    [
        `
            function anonymous(
            ) {
            return \`test \${test} value\`
            }
        `,
        '`test ${test} value`'
    ],
    [
        `
            function anonymous(
            ) {
            return \`test \\\${test} value\`
            }
        `,
        '`test \\${test} value`'
    ]
])(
    '"%s" === String(compile("%s").templateFunction)',
    (expected: string, expression: FirstParameter<typeof compile>) =>
        expect(
            String(compile(expression, [], false, false)
                .templateFunction)
        ).toStrictEqual(expected.trim().replace(/\n +/g, '\n'))
)
test.each([
    [
        `
            function anonymous(
            ) {
            return String(a + b)
            }
        `,
        '`${a + b}`'
    ],
    [
        `
            function anonymous(
            ) {
            return 'test '+(name)+' - '+(other)+' value'
            }
        `,
        '`test ${name} - ${other} value`'
    ],
    [
        `
            function anonymous(
            ) {
            return "test "+(name)+" '-' "+(other)+" value"
            }
        `,
        '`test ${name} \'-\' ${other} value`'
    ],
    [
        `
            function anonymous(
            ) {
            return "test "+(name)+" '-' "+(other)+"                  value"
            }
        `,
        `\`test \${name} '-' \${other}
                  value\``
    ],
    [
        `
            function anonymous(
            ) {
            return String(loading ? 'A' : 'B')
            }
        `,
        `\`\${loading ? 'A' : 'B'}\``
    ],
    [
        `
            function anonymous(
            ) {
            return String(loading ? 'A' : results.join(''))
            }
        `,
        `\`\${loading ? 'A' : results.join('')}\``
    ],
    [
        `
            function anonymous(
            ) {
            return "[: "+(loading ? 'A' : results.join(''))+" :]"
            }
        `,
        `\`[: \${loading ? 'A' : results.join('')} :]\``
    ],
    [
        `
            function anonymous(
            ) {
            return '[: '+(a ? '<div class="idle">loading...</div>' : ` +
                `results.join(''))+' :]'
            }
        `,
        `\`[: \${a ?\n '<div class="idle">loading...</div>' : ` +
        `results.join('')} :]\``
    ],
    [
        `
        function anonymous(
        ) {
        return ' '+(loading ?        ` +
        `    '<div class="idle">loading...</div>' :        ` +
        `    results.map(function(result) {        ` +
        `        return ('<ul>' +        ` +
        `            '<li>' +            ` +
        `            Object.keys(result)            ` +
        `                .filter(function(name) {            ` +
        `                    return ['number', 'string']            ` +
        `                        .includes(typeof result[name])            ` +
        `                })            ` +
        `                .join('') +        ` +
        `            '</li>' +        ` +
        `        '</ul>')        ` +
        `    }).join('')        ` +
        `)+''
        }
        `,
        `\` \${loading ?
            '<div class="idle">loading...</div>' :
            results.map(function(result) {
                return ('<ul>' +
                    '<li>' +
                        Object.keys(result)
                            .filter(function(name) {
                                return ['number', 'string']
                                    .includes(typeof result[name])
                            })
                            .join('') +
                    '</li>' +
                '</ul>')
            }).join('')
        }\``.replace('\n', '')
    ],
    [
        `
            function anonymous(
            ) {
            return 'test {test} value'
            }
        `,
        '`test {test} value`'
    ],
    [
        `
            function anonymous(
            ) {
            return 'test \\\${test} value \\\${test}'
            }
        `,
        '`test \\${test} value \\${test}`'
    ]
])(
    'IE 11: "%s" === String(compile("%s").templateFunction)',
    (expected: string, expression: FirstParameter<typeof compile>) => {
        const backup = POLYFILL_TEMPLATE_STRINGS.value
        POLYFILL_TEMPLATE_STRINGS.value = true

        expect(
            String(compile(expression, [], false, false).templateFunction)
        ).toStrictEqual(expected.trim().replace(/\n +/g, '\n'))

        POLYFILL_TEMPLATE_STRINGS.value = backup
    }
)
 */
///// endregion
///// region evaluate
const advancedTemplateEvaluationExample: string =
    `\`\${loading ?
        '<div class="idle">loading...</div>' :
        results.map(function(result) {
            return ('<ul>' +
                '<li>' +
                    Object.keys(result)
                        .filter(function(name) {
                            return ['number', 'string']
                                .includes(typeof result[name])
                        })
                        .join('') +
                '</li>' +
            '</ul>')
        }).join('')
    }\``.replace('\n', '')
type MandatoryGivenStringEvaluateTestTuple = [
    FirstParameter<typeof evaluate>,
    Mapping<unknown>,
    'compileError' | 'result' | 'runtimeError'
]
type GivenStringEvaluateTestTuple = [
    ...MandatoryGivenStringEvaluateTestTuple, unknown?, unknown?
]
type StringEvaluateTestTuple = [
    ...MandatoryGivenStringEvaluateTestTuple, unknown, unknown
]
test.each(([
    ['null', {}, 'result', null],
    ['this', {}, 'result', new Number(5), 5],
    ['this.a', {}, 'result', 5, {a: 5}],
    ['globalThis', {}, 'result', undefined],
    ['null', {}, 'result', null],
    ['window', {}, 'result', undefined],
    ['globalThis', {}, 'result', undefined],
    ['globalThis', {globalThis: 5}, 'result', 5],
    ['5', {}, 'result', 5],
    ['a', {a: 2}, 'result', 2],
    ['a + b', {a: 2, b: 3}, 'result', 5],
    ['a + b + this.c', {a: 2, b: 3}, 'result', 6, {c: 1}],
    ['a + b + c', {a: 2, b: 3}, 'runtimeError'],
    ['}', {a: 2}, 'compileError'],
    ['}', {}, 'compileError'],
    [
        '`test \\${test} value \\${test}`',
        {},
        'result',
        'test ${test} value ${test}'
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: false, results: []},
        'result',
        ''
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: false, results: [{a: 'a'}]},
        'result',
        '<ul><li>a</li></ul>'
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: true, results: []},
        'result',
        '<div class="idle">loading...</div>'
    ]
] as Array<GivenStringEvaluateTestTuple>)
    .map((
        parameters: GivenStringEvaluateTestTuple
    ): StringEvaluateTestTuple =>
        parameters.concat(undefined, undefined).slice(0, 5) as
            StringEvaluateTestTuple
    )
)(
    'evaluate(`%s`, %p...)[%p] === %p',
    (
        expression: string,
        scope: Mapping<unknown>,
        resultKey: string,
        expected: unknown,
        binding: unknown
    ): void => {
        const evaluation: EvaluationResult = evaluate(
            expression,
            {
                scope,
                async: false,
                execute: false,
                removeGlobalScope: true,
                binding
            }
        )

        expect(evaluation).toHaveProperty(resultKey)

        if (expected !== undefined)
            if (
                resultKey === 'result' &&
                typeof evaluation[resultKey] === 'string'
            )
                expect(evaluation[resultKey].trim())
                    .toStrictEqual(expected)
            else
                expect(evaluation[resultKey as keyof EvaluationResult])
                    .toStrictEqual(expected)
    }
)
test.each(([
    [
        '`test \\${test} value \\${test}`',
        {},
        'result',
        'test ${test} value ${test}'
    ],
    /*
        Nested quotes in code can work in IE 11 if only one type of quote
        is used according to escaping.
    */
    [
        `\`
            <div class="test">
                \\\${Object.keys(item)
                    .filter(function(name) {
                        return true
                    })
                    .join(",")
                }
            </div>
        \``.replace(/(\s\s+)|\n+/g, ''),
        {},
        'result',
        '<div class="test">' +
        '${Object.keys(item).filter(function(name) {' +
        'return true' +
        '}).join(",")}' +
        '</div>'
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: false, results: []}, 'result', ''
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: false, results: [{a: 'a'}]},
        'result',
        '<ul><li>a</li></ul>'
    ],
    [
        advancedTemplateEvaluationExample,
        {loading: true, results: []},
        'result',
        '<div class="idle">loading...</div>'
    ]
] as Array<GivenStringEvaluateTestTuple>)
    .map((parameters: GivenStringEvaluateTestTuple): StringEvaluateTestTuple =>
        parameters.concat(undefined, undefined).slice(0, 5) as
            StringEvaluateTestTuple
    )
)(
    'IE 11: evaluate(`%s`, %p...)[%p] === %p',
    (
        expression: string,
        scope: Mapping<unknown>,
        resultKey: string,
        expected: unknown,
        binding: unknown
    ): void => {
        const backup = POLYFILL_TEMPLATE_STRINGS.value
        POLYFILL_TEMPLATE_STRINGS.value = true

        const evaluation: EvaluationResult = evaluate(
            expression,
            {
                scope,
                execute: false,
                removeGlobalScope: true,
                binding
            }
        )

        expect(evaluation).toHaveProperty(resultKey)

        if (expected !== undefined)
            if (
                resultKey === 'result' &&
                typeof evaluation[resultKey] === 'string'
            )
                expect(evaluation[resultKey].trim())
                    .toStrictEqual(expected)
            else
                expect(evaluation[resultKey as keyof EvaluationResult])
                    .toStrictEqual(expected)

        POLYFILL_TEMPLATE_STRINGS.value = backup
    }
)
test('evaluateOrThrowError', () => {
    expect(() => {
        evaluateOrThrowError('notExistingVariable')
    })
        .toThrow()
})
testEach(
    'convertToValidVariableName',
    convertToValidVariableName,

    ['', ''],
    ['a', 'a'],
    ['_a', '_a'],
    ['_a_a', '_a_a'],
    ['_aA', '_a-a'],
    ['aA', '-a-a'],
    ['aA', '-a--a'],
    ['aA', '--a--a']
)
if (TARGET_TECHNOLOGY === 'node')
    testEach(
        'parseEncodedObject',
        parseEncodedObject,

        [null, ''],
        [null, 'null'],
        [{a: undefined}, '{a: undefined}'],
        [{a: undefined}, Buffer.from('{a: undefined}').toString('base64')],
        [{a: 2}, '{a: 2}'],
        [{a: 1}, Buffer.from('{a: 1}').toString('base64')],
        [null, 'null'],
        [null, Buffer.from('null').toString('base64')],
        [{}, '{}'],
        [{}, Buffer.from('{}').toString('base64')],
        [null, '{a: a}'],
        [null, Buffer.from('{a: a}').toString('base64')],
        [{a: 2}, '{a: scope.a}', {a: 2}],
        [{a: 2}, Buffer.from('{a: scope.a}').toString('base64'), {a: 2}]
    )
