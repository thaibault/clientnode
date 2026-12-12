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
import {describe, expect, test} from '@jest/globals'

import {
    copy, evaluateAsyncDynamicData, evaluateDynamicData, removeKeysInEvaluation
} from '../../object'
import {testEach, testEachResolvedPromise} from '../../test-helper'

/* eslint-disable camelcase -- indicator key is defined by the api */
testEachResolvedPromise(
    'evaluateAsyncDynamicData',
    evaluateAsyncDynamicData,

    [4, {__async_evaluate__: 'Promise.resolve(1 + 3)'}],
    [[1], [{__async_evaluate__: 'Promise.resolve(1)'}]],
    [['1'], [{__async_evaluate__: `Promise.resolve('1')`}]]
)
/* eslint-enable camelcase */
/*
    NOTE: Data structures may reference the same object multiple times (e.g.
    after being copied with preserved references). Such objects must not be
    traversed and wrapped into proxies multiple times.
*/
describe('evaluateDynamicData with shared references', (): void => {
    test('shared dynamic value', (): void => {
        const shared = {__evaluate__: '1 + 1'}

        expect(evaluateDynamicData({a: shared, b: shared}))
            .toStrictEqual({a: 2, b: 2})
    })
    test('shared container of dynamic values', (): void => {
        const shared = {value: {__evaluate__: 'self.c'}}

        expect(evaluateDynamicData({
            a: shared,
            b: shared,
            c: 2,
            d: {__evaluate__: 'self.a.value + self.b.value'}
        })).toStrictEqual({a: {value: 2}, b: {value: 2}, c: 2, d: 4})
    })
    test('shared nested containers and lists', (): void => {
        const shared = {
            value: {nested: {__evaluate__: 'self.c'}},
            list: [{__evaluate__: 'self.c'}]
        }

        expect(evaluateDynamicData({
            a: shared,
            b: {deeper: shared},
            c: 3,
            d: {__evaluate__: 'self.a.value.nested + self.b.deeper.list[0]'}
        })).toStrictEqual({
            a: {value: {nested: 3}, list: [3]},
            b: {deeper: {value: {nested: 3}, list: [3]}},
            c: 3,
            d: 6
        })
    })
    test('copied data with shared references', (): void => {
        const shared = {value: {__evaluate__: 'self.c'}}

        expect(evaluateDynamicData(copy({
            a: shared,
            b: shared,
            c: 2,
            d: {__evaluate__: 'self.a.value + self.b.value'}
        }))).toStrictEqual({a: {value: 2}, b: {value: 2}, c: 2, d: 4})
    })
})
testEach(
    'evaluateDynamicData',
    evaluateDynamicData,

    [null, null],
    [false, false],
    ['1', '1'],
    [3, 3],
    [{}, {}],
    [{a: null}, {a: null}],
    [4, {__evaluate__: '1 + 3'}],
    [[1], [{__evaluate__: '1'}]],
    [['1'], [{__evaluate__: `'1'`}]],
    [{a: 'a'}, {a: {__evaluate__: `'a'`}}],
    [{a: 1}, {a: {__evaluate__: '1'}}],
    [
        {a: {__evaluate__: 'self.b'}, b: 2},
        {a: {__evaluate__: 'self.b'}, b: 2},
        {
            scope: {},
            selfReferenceName: 'self',
            expressionIndicatorKey: '__run__'
        }
    ],
    [
        {a: 1, b: 1},
        {a: {__run: '_.b'}, b: 1},
        {
            scope: {},
            selfReferenceName: '_',
            expressionIndicatorKey: '__run'
        }
    ],
    [
        {a: [1], b: 1},
        {a: [{__run: 'self.b'}], b: 1},
        {
            scope: {},
            selfReferenceName: 'self',
            expressionIndicatorKey: '__run'
        }
    ],
    [{a: 2, b: 2}, {a: {__evaluate__: 'self.b'}, b: 2}],
    [
        {a: 2, b: 2},
        {a: {__evaluate__: 'c.b'}, b: 2},
        {
            scope: {},
            selfReferenceName: 'c'
        }
    ],
    [
        {a: 2, b: 2, c: 2},
        {
            a: {__evaluate__: 'self.b'},
            b: {__evaluate__: 'self.c'},
            c: 2
        }
    ],
    [
        {a: 3, b: 3, c: 3, d: 3, e: 3, f: 3},
        {
            a: {__execute__: 'return self.b'},
            b: {__execute__: 'return self.c'},
            c: {__execute__: 'return self.d'},
            d: {__execute__: 'return self.e'},
            e: {__execute__: 'return self.f'},
            f: 3
        }
    ],
    [
        {
            commandLine: {
                test: {
                    command: 'run node && run jsdom',
                    environments: ['node', 'jsdom']
                }
            },
            generic: {isWeb: true}
        },
        {
            commandLine: {
                test: {
                    command: {
                        __evaluate__:
                            'self.commandLine.test.environments' +
                                '.map((environment) => `run ${environment}`)' +
                                '.join(\' && \')'
                    },
                    environments: {
                        __evaluate__: `['node'].concat(
                            self.generic.isWeb ? 'jsdom' : []
                        )`
                    }
                }
            },
            generic: {isWeb: true}
        }
    ],
    [
        {
            module: {preprocessor: {
                ejs: {options: {locals: {
                    LANGUAGES: ['enUS', 'deDE'],
                    NAME: 'web-documentation'
                }}},
                html: {options: {locals: {
                    LANGUAGES: ['enUS', 'deDE'],
                    NAME: 'web-documentation'
                }}}
            }}
        },
        {
            module: {preprocessor: {
                ejs: {options: {locals: {
                    LANGUAGES: {
                        __evaluate__:
                            'self.module.preprocessor.html.options.locals' +
                            '.NAME === \'web-documentation\' ? ' +
                            '[\'enUS\', \'deDE\'] : [\'enUS\']'
                    },
                    NAME: 'web-documentation'
                }}},
                html: {options: {locals: {
                    __evaluate__: 'self.module.preprocessor.ejs.options.locals'
                }}}
            }}
        }
    ],
    [
        {a: 3, b: {d: {e: 3}}, c: {d: {e: 3}}},
        {
            a: {__evaluate__: 'self.b.d.e'},
            b: {__evaluate__: 'self.c'},
            c: {d: {e: 3}}
        }
    ],
    [
        {
            a: 'kk <-> "1", "2", "3" <-> jj',
            b: 'kk <-> "1", "2", "3" <-> jj',
            c: 'kk <-> "1", "2", "3" <-> jj',
            d: 'kk <-> "1", "2", "3" <-> jj',
            e: 'kk <-> "1", "2", "3" <-> jj',
            f: {i: 'kk <-> "1", "2", "3" <-> jj'},
            g: {h: {i: 'kk <-> "1", "2", "3" <-> jj'}},
            j: 'jj',
            k: 'kk <-> "1", "2", "3"',
            l: [1, 2, 3],
            m: {a: [1, 2, 3]},
            n: {a: [1, 2, 3]},
            o: [{a: 2, b: [[[100]]]}]
        },
        {
            n: {__evaluate__: '{a: [1, 2, 3]}'},
            b: {__evaluate__: 'self.c'},
            f: {__evaluate__: 'self.g.h'},
            d: {__evaluate__: 'self.e'},
            a: {__evaluate__: 'self.b'},
            e: {__evaluate__: 'self.f.i'},
            k: {__evaluate__: '`kk <-> "${self.l.join(\'", "\')}"`'},
            c: {__evaluate__: 'self.d'},
            o: [{a: 2, b: [[[{__evaluate__: '10 ** 2'}]]]}],
            l: {__evaluate__: 'self.m.a'},
            g: {h: {i: {__evaluate__: '`${self.k} <-> ${self.j}`'}}},
            m: {a: [1, 2, {__evaluate__: '3'}]},
            j: 'jj'
        }
    ],
    [
        {a: [2], b: {d: {e: [2]}}, c: {d: {e: [2]}}},
        {
            a: {__evaluate__: '_.b.d.e'},
            b: {__evaluate__: '_.c'},
            c: {d: {e: {__evaluate__: 'tools.copy([2])'}}}
        },
        {scope: {tools: {copy}}, selfReferenceName: '_'}
    ],
    [
        {a: {b: 1, c: 1}},
        {a: {
            b: 1,
            c: {__evaluate__: 'self.a.b'}
        }}
    ],
    [
        {a: {b: null, c: null}},
        {a: {
            b: null,
            c: {__evaluate__: 'self.a.b'}
        }}
    ],
    [
        {a: {b: undefined, c: undefined}},
        {a: {
            b: undefined,
            c: {__evaluate__: 'self.a.b'}
        }}
    ],
    [
        {a: {b: 'jau', c: 'jau'}},
        {a: {
            b: 'jau',
            c: {__evaluate__: 'self.a.b'}
        }}
    ],
    [
        {a: {b: {c: 'jau', d: 'jau'}}},
        {a: {
            b: {
                c: 'jau',
                d: {__evaluate__: 'self.a.b.c'}
            }
        }}
    ],
    [
        {a: {b: 'test', c: 'tet'}},
        {a: {
            b: {__evaluate__: '"t" + "es" + "t"'},
            c: {__evaluate__: 'removeS(self.a.b)'}
        }},
        {
            scope: {
                removeS: (value: string): string =>
                    value.replace('s', '')
            }
        }
    ],
    [
        {a: 'a', b: 'a'},
        {
            a: {__evaluate__: 'toString(self.b)'},
            b: {__evaluate__: `'a'`}
        },
        {scope: {toString: (value: string): string => value}}
    ],
    [
        {a: ['a'], b: {a: 2}},
        {
            a: {__evaluate__: 'Object.getOwnPropertyNames(self.b)'},
            b: {__evaluate__: '{a: 2}'}
        }
    ],
    [
        {a: ['a'], b: {a: 2}},
        {
            a: {__evaluate__: 'Reflect.ownKeys(self.b)'},
            b: {__evaluate__: '{a: 2}'}
        }
    ],
    [
        {a: ['a', 'b'], b: {a: 1, b: 2}, c: {a: 1, b: 2}},
        {
            a: {__evaluate__: 'Object.getOwnPropertyNames(self.b)'},
            b: {__evaluate__: 'self.c'},
            c: {__execute__: 'return {a: 1, b: 2}'}
        }
    ],
    /*
        NOTE: This describes a workaround until the "ownKeys" proxy trap works
        for this use cases.
    */
    [
        {a: ['a'], b: {a: 2}},
        {
            a: {__evaluate__: 'Object.keys(resolve(self.b))'},
            b: {__evaluate__: '{a: 2}'}
        }
    ],
    [
        {a: ['a', 'b', 'c'], b: {a: 1, b: 2, c: 3}},
        {
            a: {
                __evaluate__: `(() => {
                    const result = []
                    for (const key in resolve(self.b))
                        result.push(key)
                    return result
                })()`
            },
            b: {__evaluate__: '{a: 1, b: 2, c: 3}'}
        }
    ]
)
testEach(
    'removeKeysInEvaluation',
    removeKeysInEvaluation,

    [{}, {}],
    [{a: 2}, {a: 2}],
    [{__evaluate__: ''}, {a: 2, __evaluate__: ''}],
    [
        {a: 2, b: {__evaluate__: ''}},
        {a: 2, b: {__evaluate__: '', c: 4}}
    ]
)
