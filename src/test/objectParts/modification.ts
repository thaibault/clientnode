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
import type {PlainObject, SecondParameter} from '../../type'

import {expect, test} from '@jest/globals'

import {extend, mask, modifyObject} from '../../object'
import {testEach} from '../../test-helper'

test('extend', () => {
    const target: PlainObject = {a: [1, 2]}
    extend(true, target, {a: [3, 4]})
    expect(target).toStrictEqual({a: [3, 4]})

    const blob = new Blob()
    extend(true, target, {blob} as unknown as PlainObject)
    expect(target.blob).toStrictEqual(blob)
})
const bufferA = new Buffer(0)
const bufferB = new Buffer(1)
const arrayBufferA = new ArrayBuffer(1)
const arrayBufferB = new ArrayBuffer(2)
testEach(
    'extend',
    extend,

    [[], []],
    [{}, {}],
    [{a: 1}, {a: 1}],
    [{a: 2}, {a: 1}, {a: 2}],
    [{a: 2}, {}, {a: 1}, {a: 2}],
    [{a: 2}, {}, {a: 1}, {a: 2}],
    [{a: 2, b: {b: 1}}, {a: 1, b: {a: 1}}, {a: 2, b: {b: 1}}],
    [{a: {b: bufferB}}, {a: {b: bufferA}}, {a: {b: bufferB}}],
    [{a: {b: arrayBufferB}}, {a: {b: arrayBufferA}}, {a: {b: arrayBufferB}}],
    [[1], [1, 2], [1]],
    [new Map(), new Map()],
    [new Set(), new Set()],
    [new Map([['a', 1]]), new Map([['a', 1]])],
    [new Map([['a', 2]]), new Map([['a', 1]]), new Map([['a', 2]])],
    [
        new Map([['a', 2]]),
        new Map(),
        new Map([['a', 1]]),
        new Map([['a', 2]])
    ],
    [
        new Map([['a', 2]]),
        new Map(),
        new Map([['a', 1]]),
        new Map([['a', 2]])
    ],
    [
        new Map<string, Map<string, number> | number>(
            [['a', 2], ['b', new Map([['b', 1]])]]
        ),
        new Map<string, Map<string, number> | number>(
            [['a', 1], ['b', new Map<string, number>([['a', 1]])]]
        ),
        new Map<string, Map<string, number> | number>(
            [['a', 2], ['b', new Map<string, number>([['b', 1]])]]
        )
    ],
    [{}, true, {}],
    [
        {a: 2, b: {a: 1, b: 1}},
        true,
        {a: 1, b: {a: 1}},
        {a: 2, b: {b: 1}}
    ],
    [
        {a: 2, b: {a: [], b: 1}},
        true,
        {a: 1, b: {a: []}},
        {a: 2, b: {b: 1}}
    ],
    [{a: {a: [3, 4]}}, true, {a: {a: [1, 2]}}, {a: {a: [3, 4]}}],
    [{a: {a: null}}, true, {a: {a: [1, 2]}}, {a: {a: null}}],
    [{a: true}, true, {a: {a: [1, 2]}}, {a: true}],
    [{a: {_a: 1, b: 2}}, true, {a: {_a: 1}}, {a: {b: 2}}],
    [{a: 2, _a: 1}, false, {_a: 1}, {a: 2}],
    [false, true, {a: {a: [1, 2]}}, false],
    [
        undefined,
        true,
        {a: {a: [1, 2]}},
        undefined as unknown as PlainObject
    ],
    [{a: 3}, true, {a: 1}, {a: 2}, {a: 3}],
    [[1, 2], true, [1], [1, 2]],
    [[1], true, [1, 2], [1]],
    [new Map(), true, new Map()],
    [
        new Map<string, Map<string, number> | number>(
            [['a', 2], ['b', new Map([['a', 1], ['b', 1]])]]
        ),
        true,
        new Map<string, Map<string, number> | number>(
            [['a', 1], ['b', new Map([['a', 1]])]]
        ),
        new Map<string, Map<string, number> | number>(
            [['a', 2], ['b', new Map([['b', 1]])]]
        )
    ],
    [
        new Map<string, Map<string, [] | number> | number>(
            [
                ['a', 2],
                ['b', new Map<string, [] | number>([['a', []], ['b', 1]])]
            ]
        ),
        true,
        new Map<string, Map<string, []> | number>(
            [['a', 1], ['b', new Map([['a', []]])]]
        ),
        new Map<string, Map<string, number> | number>(
            [['a', 2], ['b', new Map([['b', 1]])]]
        )
    ],
    [
        new Map<string, Map<string, Array<number>>>(
            [['a', new Map<string, Array<number>>([['a', [3, 4]]])]]
        ),
        true,
        new Map<string, Map<string, Array<number>>>(
            [['a', new Map([['a', [1, 2]]])]]
        ),
        new Map<string, Map<string, Array<number>>>(
            [['a', new Map([['a', [3, 4]]])]]
        )
    ],
    [[1, 2], [1, 2], undefined],
    [undefined, true, [1, 2], undefined as unknown as PlainObject],
    [null, [1, 2], null]
)
testEach(
    'mask',
    mask,

    [{}, {}, {}],
    [{a: 2}, {a: 2}, {}],
    [{}, {a: 2}, {include: false}],
    [{a: 2}, {a: 2}, {include: true}],
    [{a: 2}, {a: 2}, {include: {a: true}}],
    [{}, {a: 2}, {include: {b: true}}],
    [{}, {a: 2}, {include: {a: false}}],
    [{}, {a: 2}, {include: {b: false}}],
    [{a: 2}, {a: 2, b: 3}, {include: {a: true}}],
    [{}, {a: 2, b: 3}, {include: {}}],
    [{b: 3}, {a: 2, b: 3}, {include: {a: false, b: true}}],
    [{b: {a: 2}}, {a: 2, b: {a: 2}}, {include: {a: false, b: true}}],
    [{b: {}}, {a: 2, b: {a: 2}}, {include: {a: false, b: {}}}],
    [{b: {a: 2}}, {a: 2, b: {a: 2}}, {include: {a: false, b: {a: true}}}],
    [
        {a: 2, b: {}},
        {a: 2, b: {a: 2}},
        {include: {a: true, b: {a: false}}}
    ],
    [
        {a: 2, b: {}},
        {a: 2, b: {a: 2}},
        {include: {a: true, b: {a: false}, c: true}}
    ],
    [
        {a: 2, b: {a: 2}},
        {a: 2, b: {a: 2}},
        {include: {a: true, b: {a: true}}}
    ],
    [
        {a: {a: {a: {a: 2}}}},
        {a: {a: {a: {a: 2, b: 3}}}},
        {include: {a: {a: {a: {a: true}}}}}
    ],
    [
        {a: {a: {a: {a: 2, b: 3}}}},
        {a: {a: {a: {a: 2, b: 3}}}},
        {include: {a: {a: {a: true}}}}
    ],
    [{}, {a: 2}, {exclude: true}],
    [{a: 2}, {a: 2}, {exclude: false}],
    [{}, {a: 2}, {exclude: {a: true}}],
    [{a: 2}, {a: 2}, {exclude: {b: true}}],
    [{a: 2}, {a: 2}, {exclude: {b: true}}],
    [{a: 2}, {a: 2, b: 3}, {exclude: {b: true}}],
    [{a: 2, b: 3}, {a: 2, b: 3}, {exclude: {b: false}}],
    [{a: 2, b: {a: 2}}, {a: 2, b: {a: 2}}, {exclude: {b: {}}}],
    [{a: 2, b: {}}, {a: 2, b: {a: 2}}, {exclude: {b: {a: true}}}],
    [{a: 2}, {a: 2, b: {a: 2}}, {exclude: {b: true}}],
    [{a: 2, b: {a: 2}}, {a: 2, b: {a: 2}}, {exclude: {b: {a: false}}}],
    [
        {a: {a: {a: {b: 3}}}},
        {a: {a: {a: {a: 2, b: 3}}}},
        {exclude: {a: {a: {a: {a: true}}}}}
    ],
    [
        {a: {a: {}}},
        {a: {a: {a: {a: 2, b: 3}}}},
        {exclude: {a: {a: {a: true}}}}
    ],
    [{a: 'a'}, {a: 'a', b: 'b'}, {exclude: ['b']}],
    [{b: 'b'}, {a: 'a', b: 'b'}, {include: ['b']}]
)
test.each([
    [{}, {}, {}, {}],
    [{a: 2}, {}, {a: 2}, {}],
    [{a: 2}, {b: 1}, {a: 2}, {b: 1}],
    [{}, {}, {a: 2}, {__remove__: 'a'}],
    [{}, {}, {a: 2}, {__remove__: ['a']}],
    [{a: [1, 2]}, {}, {a: [2]}, {a: {__prepend__: 1}}],
    [{a: [2]}, {}, {a: [2]}, {a: {__remove__: 1}}],
    [{a: [2]}, {}, {a: [2, 1]}, {a: {__remove__: 1}}],
    [{a: []}, {}, {a: [2, 1]}, {a: {__remove__: [1, 2]}}],
    [{a: []}, {}, {a: [1]}, {a: {__remove__: 1}}],
    [{a: []}, {}, {a: [1]}, {a: {__remove__: [1, 2]}}],
    [{a: [2, 1]}, {}, {a: [2]}, {a: {__append__: 1}}],
    [{a: [2, 1, 2]}, {}, {a: [2]}, {a: {__append__: [1, 2]}}],
    [
        {a: [2, 1, 2]},
        {b: 1},
        {a: [2]},
        {a: {__append__: [1, 2]}, b: 1}
    ],
    [
        {a: [2, 1, 2]},
        {b: 1},
        {a: [2]},
        {a: {add: [1, 2]}, b: 1},
        'rm',
        'unshift',
        'add'
    ],
    [
        {a: [2]},
        {a: {__prepend__: 1}},
        {a: [2]},
        {a: {__prepend__: 1}},
        '_r',
        '_p'
    ],
    [{a: [1, 3, 2]}, {}, {a: [2]}, {a: {__prepend__: [1, 3]}}],
    [
        {a: ['s', 2, 1, 2]},
        {},
        {a: [2]},
        {a: {__append__: [1, 2], __prepend__: 's'}}
    ],
    [
        {a: ['s', 2]},
        {},
        {a: [2, 2]},
        {a: {__prepend__: 's', __remove__: 2}}
    ],
    [
        {a: ['s']},
        {},
        {a: [2, 2]},
        {a: {__prepend__: 's', __remove__: [2, 2]}}
    ],
    [
        {a: ['s', 1, 'a']},
        {},
        {a: [2, 1, 2]},
        {a: {__prepend__: 's', __remove__: [2, 2], __append__: 'a'}}
    ],
    [
        {a: [2, 's', 2]},
        {},
        {a: [2, 1, 2]},
        {a: {__1__: 's'}}
    ],
    // A nested object in an array should be extended.
    [
        {a: [1, {a: 2, b: 3}, 2]},
        {},
        {a: [1, {a: 1, b: 3}, 2]},
        {a: {__1__: {a: 2}}}
    ],
    // Index assignment is not present. Nothing will be modified.
    [
        {a: [2, 1, 2]},
        {a: {__3__: 's'}},
        {a: [2, 1, 2]},
        {a: {__3__: 's'}}
    ],
    [
        {a: [2, 1, 2]},
        {a: {__evaluate__: 's'}},
        {a: [2, 1, 2]},
        {a: {__evaluate__: 's'}}
    ]
])(
    '%p (=> %p) === modifyObject(%p, %p, ...%p)',
    (
        sliced: ReturnType<typeof modifyObject>,
        modified: SecondParameter<typeof modifyObject>,
        ...parameters: Parameters<typeof modifyObject>
    ) => {
        expect(modifyObject(...parameters)).toStrictEqual(sliced)
        expect(parameters[1]).toStrictEqual(modified)
    }
)
