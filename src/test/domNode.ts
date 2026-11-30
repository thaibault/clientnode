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
import {expect, jest, test} from '@jest/globals'

import {
    closest,
    createDomNodes,
    fade,
    fadeIn,
    fadeOut,
    getAll,
    getParents,
    getText,
    isEquivalent,
    isHidden,
    onDocumentReady,
    replace,
    unwrap,
    wrap
} from '../domNode'
import {testEach, testEachAgainstSameExpectation} from '../test-helper'

declare const TARGET_TECHNOLOGY: string

const TEST_ENVIRONMENT: string = (
    typeof TARGET_TECHNOLOGY === 'undefined' || TARGET_TECHNOLOGY === 'node'
) ?
    typeof document === 'undefined' ?
        'node' :
        'node-with-dom' :
    'browser'

if (TEST_ENVIRONMENT !== 'node') {
    const divElement = document.createElement('div')


    test.each([
        [null, '<div></div>', 'p'],
        ['DIV', '<div></div>', 'div'],
        [null, '<div></div>', 'div', true],
        ['DIV', '<div><div id="start"></div></div>', 'div'],
        ['P', '<div><p><a id="start"></a></p></div>', 'p'],
        ['DIV', '<div><p><a id="start"></a></p></div>', 'div']
    ])(
        '%o === closest(%o, %s, %b)',
        (expected, domNodes, selector, startWithParent = false) => {
            const rootNode = createDomNodes<Element>(domNodes)

            expect(
                closest(
                    rootNode.querySelector('#start') as Node | null || rootNode,
                    selector,
                    startWithParent
                )?.nodeName || null
            ).toEqual(expected)
        }
    )
    test('createDomNodes', () => {
        const document = createDomNodes('<div></div>')

        expect(document.nodeName).toStrictEqual('DIV')
        expect(document.parentNode).toBeNull()
    })

    test('fade', () => {
        void expect(fade(divElement)).resolves.toBeUndefined()
    })

    test('fadeIn', () => {
        void expect(fadeIn(divElement)).resolves.toBeUndefined()
    })

    test('fadeOut', () => {
        void expect(fadeOut(divElement)).resolves.toBeUndefined()
    })

    testEach(
        'getAll',
        getAll,

        [[divElement], divElement]
    )

    test.each([
        [[], '<div></div>'],
        [['DIV'], '<div><div id="start"></div></div>'],
        [['P', 'DIV'], '<div><p><a id="start"></a></p></div>'],
        [
            ['P', 'DIV', 'DIV'],
            '<div><div><p><a id="start"></a></p></div></div>'
        ]
    ])('%o === getParents(%o)', (expected, domNodes) => {
        const rootNode = createDomNodes<Element>(domNodes)

        expect(
            getParents(
                rootNode.querySelector('#start') as Node | null || rootNode
            ).map((node) => node.nodeName)
        ).toEqual(expected)
    })

    testEach(
        'getText',
        getText,

        [[], divElement],
        [['hans'], createDomNodes('<div>hans</div>')],
        [[], createDomNodes('<div><div>hans</div</div>')],
        [['hans'], createDomNodes('<div><div>hans</div</div>'), true],
        [['hans'], createDomNodes('<div>hans<div>peter</div></div>')],
        [
            ['hans', 'peter'],
            createDomNodes('<div>hans<div>peter</div></div>'),
            true
        ],
        [
            ['hans', 'peter'],
            createDomNodes('<div><div>hans<p><a>peter</a></p></div></div>'),
            true
        ]
    )

    testEachAgainstSameExpectation(
        'isEquivalent',
        isEquivalent,
        true,

        ['test', 'test'],
        ['test test', 'test test'],
        ['<div>', '<div>'],
        ['<div class>', '<div class="">'],
        ['<div style>', '<div style="">'],
        ['<div></div>', '<div>'],
        ['<div class="a"></div>', '<div class="a"></div>'],
        [
            createDomNodes('<a target="_blank" class="a"></a>'),
            '<a class="a" target="_blank"></a>'
        ],
        [
            '<a target="_blank" class="a"></a>',
            '<a class="a" target="_blank"></a>'
        ],
        [
            '<a target="_blank" class="a"><div b="3" a="2"></div></a>',
            '<a class="a" target="_blank"><div a="2" b="3"></div></a>'
        ],
        [
            `
                <a target="_blank" class="a b">
                    <div b="3" a="2"></div>
                </a>
            `,
            `
                <a class="a b" target="_blank">
                    <div a="2" b="3"></div>
                </a>
            `
        ],
        ['<div>a</div><div>b</div>', '<div>a</div><div>b</div>'],
        ['<div>a</div>b', '<div>a</div>b'],
        ['<br>', '<br />'],
        ['<div><br><br /></div>', '<div><br /><br /></div>'],
        [
            ' <div style="">' +
            'german<!--deDE--><!--enUS: english --> </div>',
            ' <div style="">german<!--deDE--><!--enUS: english --> ' +
            '</div>'
        ],
        ['a<br>', 'a<br />', true]
    )
    testEachAgainstSameExpectation(
        'isEquivalent',
        isEquivalent,
        false,

        ['test', ''],
        ['test', 'hans'],
        ['test test', 'testtest'],
        ['test test:', ''],
        ['<div class="a"></div>', '<div>'],
        [
            createDomNodes('<a class="a"></a>'),
            '<a class="a" target="_blank"></a>'
        ],
        [
            '<a target="_blank" class="a"><div a="2"></div></a>',
            '<a class="a" target="_blank"></a>'
        ],
        ['<div>a</div>b', '<div>a</div>c'],
        [' <div>a</div>', '<div>a</div>'],
        ['<div>a</div><div>bc</div>', '<div>a</div><div>b</div>'],
        ['text', 'text a'],
        ['text', 'text a'],
        ['text', 'text a & +']
    )

    test('isHidden', () => {
        const domNode =
            createDomNodes<HTMLDivElement>('<div></div>')
        domNode.style.height = '100px'
        domNode.style.width = '100px'

        // Not connected to DOM.
        expect(isHidden(domNode)).toStrictEqual(true)

        document.body.appendChild(domNode)

        // Connected to DOM.
        expect(isHidden(domNode)).toStrictEqual(false)

        // Hidden via CSS.
        domNode.style.display = 'none'
        expect(isHidden(domNode)).toStrictEqual(true)
        // Hidden block elements still take space in layout.
        domNode.style.display = 'block'
        domNode.style.visibility = 'hidden'
        expect(isHidden(domNode)).toStrictEqual(false)
        domNode.style.height = '0'
        domNode.style.width = '0'
        expect(isHidden(domNode)).toStrictEqual(true)
        domNode.style.height = '100px'
        domNode.style.width = '100px'
        domNode.style.display = 'inline'
        expect(isHidden(domNode)).toStrictEqual(true)

        domNode.textContent = 'some content'
        expect(isHidden(domNode)).toStrictEqual(false)

        // Parent is hidden.
        const wrapperDomNode = createDomNodes<HTMLDivElement>(
            '<div><div id="target"></div></div>'
        )
        document.body.appendChild(wrapperDomNode)
        const nestedDomNode =
            wrapperDomNode.querySelector('#target') as HTMLDivElement
        expect(isHidden(nestedDomNode)).toStrictEqual(false)
        wrapperDomNode.style.display = 'none'
        expect(isHidden(nestedDomNode)).toStrictEqual(true)

        // Form input is visible/hidden.
        const inputDomNode =
            createDomNodes<HTMLDivElement>('<input />')
        document.body.appendChild(inputDomNode)
        expect(isHidden(inputDomNode)).toStrictEqual(false)
        inputDomNode.setAttribute('type', 'hidden')
        expect(isHidden(inputDomNode)).toStrictEqual(true)
    })

    test('onDocumentReady', async () => {
        const mockCallback = jest.fn()
        await onDocumentReady(mockCallback)
        expect(mockCallback).toHaveBeenCalledTimes(1)
    })

    test('replace', () => {
        const context = createDomNodes<HTMLDivElement>('<div><p></p></div>')
        const domNode = context.querySelector('p')
        const replacement = createDomNodes('<span></span>')

        replace(domNode as HTMLElement, replacement)

        expect(isEquivalent(context, '<div><span></span></div>'))
            .toStrictEqual(true)
    })

    test.each(
        [
            ['<div><wrapper><p></p></wrapper></div>', '<div><p></p></div>', 1],
            [
                '<div><wrapper><p></p>text</wrapper></div>',
                '<div><p></p>text</div>',
                2
            ],
            ['<wrapper>text</wrapper>', '<wrapper>text</wrapper>', 1],
            ['<div><wrapper></wrapper></div>', '<div></div>', 0]
        ]
    )(
        '%s => %s; unwrap().length === %d',
        (context, expectedContext, expectedChildNodesLength) => {
            const contextDomNode = createDomNodes<HTMLElement>(context)
            const wrapper =
                contextDomNode.querySelector<HTMLElement>('wrapper') ??
                contextDomNode

            expect(unwrap(wrapper))
                .toHaveProperty('length', expectedChildNodesLength)

            expect(isEquivalent(contextDomNode, expectedContext))
                .toStrictEqual(true)
        }
    )

    test('bound unwrap', () => {
        const boundWrapperContext = createDomNodes<HTMLElement>(
            '<div><wrapper><div></div></wrapper></div>'
        )
        const boundWrapper =
            boundWrapperContext.querySelector<HTMLElement>('wrapper') ??
            boundWrapperContext

        document.body.appendChild(boundWrapperContext)

        expect(unwrap(boundWrapper)).toHaveProperty('length', 1)

        expect(isEquivalent(boundWrapperContext, '<div><div></div></div>'))
            .toStrictEqual(true)
    })

    test('wrap', () => {
        const domNode = createDomNodes('<div></div>')
        const wrapper = createDomNodes<HTMLElement>('<wrapper></wrapper>')

        wrap(domNode, wrapper)

        expect(isEquivalent(wrapper, '<wrapper><div></div></wrapper>'))
            .toStrictEqual(true)

        const boundWrapper = createDomNodes<HTMLElement>('<wrapper></wrapper>')

        document.body.appendChild(boundWrapper)

        wrap(wrapper, boundWrapper)

        expect(isEquivalent(
            boundWrapper, '<wrapper><wrapper><div></div></wrapper></wrapper>'
        )).toStrictEqual(true)
    })
}
