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
*/
import {
    TEST_DEFINED_SYMBOL,
    TEST_THROW_SYMBOL,
    TEST_UNDEFINED_SYMBOL,
    testEach,
    testEachAgainstResolvedPromise,
    testEachAgainstSameExpectation,
    testEachRejectedPromise,
    testEachRejectedPromiseAgainstResolvedPromise,
    testEachRejectedPromiseAgainstSameExpectation,
    testEachRejectedPromiseAgainstSameResolvedPromise,
    testEachRejectedPromiseWithSingleParameterAgainstSameExpectation,
    testEachRejectedPromiseWithSingleParameterAgainstSameResolvedPromise,
    testEachResolvedPromise,
    testEachResolvedPromiseAgainstResolvedPromise,
    testEachResolvedPromiseAgainstSameExpectation,
    testEachResolvedPromiseAgainstSameResolvedPromise,
    testEachResolvedPromiseWithSingleParameterAgainstSameExpectation,
    testEachResolvedPromiseWithSingleParameterAgainstSameResolvedPromise,
    testEachSingleParameterAgainstSameExpectation
} from '../test-helper'

const add = (first: number, second: number): number => first + second
const double = (value: number): number => value * 2
const fail = (_value: number): never => {
    throw new Error('fail')
}
const nothing = (): void => {
    // Return nothing.
}
const resolveSum = (first: number, second = 0): Promise<number> =>
    Promise.resolve(first + second)
const reject = (_first: number, _second = 0): Promise<never> =>
    Promise.reject(new Error('fail'))
const sign = (value: number): number => Math.sign(value)

testEach<typeof double>('double', double, [2, 1], [4, 2])
testEach<typeof fail>('fail', fail, [TEST_THROW_SYMBOL, 1])
testEach<typeof nothing>('nothing', nothing, [TEST_UNDEFINED_SYMBOL])
testEach.skip<typeof double>('double', double, [0, 1])
testEachAgainstResolvedPromise<typeof double>(
    'double', double, [Promise.resolve(2), 1]
)
testEachResolvedPromise<typeof resolveSum>(
    'resolveSum', resolveSum, [3, 1, 2], [TEST_DEFINED_SYMBOL, 1]
)
testEachResolvedPromiseAgainstResolvedPromise<typeof resolveSum>(
    'resolveSum', resolveSum, [Promise.resolve(3), 1, 2]
)
testEachRejectedPromise<typeof reject>(
    'reject', reject, [new Error('fail'), 1], [TEST_DEFINED_SYMBOL, 2]
)
testEachRejectedPromiseAgainstResolvedPromise<typeof reject>(
    'reject', reject, [Promise.resolve(new Error('fail')), 1]
)
testEachSingleParameterAgainstSameExpectation<typeof sign>(
    'sign', sign, 1, 1, 2
)
testEachSingleParameterAgainstSameExpectation<typeof fail>(
    'fail', fail, TEST_THROW_SYMBOL, 1
)
testEachResolvedPromiseWithSingleParameterAgainstSameExpectation<
    typeof resolveSum
>('resolveSum', resolveSum, 1, 1)
testEachResolvedPromiseWithSingleParameterAgainstSameResolvedPromise<
    typeof resolveSum
>('resolveSum', resolveSum, Promise.resolve(2), 2)
testEachRejectedPromiseWithSingleParameterAgainstSameExpectation<
    typeof reject
>('reject', reject, new Error('fail'), 1, 2)
testEachRejectedPromiseWithSingleParameterAgainstSameResolvedPromise<
    typeof reject
>('reject', reject, Promise.resolve(new Error('fail')), 1)
testEachAgainstSameExpectation<typeof add>('add', add, 3, [1, 2], [2, 1])
testEachAgainstSameExpectation<typeof fail>(
    'fail', fail, TEST_THROW_SYMBOL, [1]
)
testEachResolvedPromiseAgainstSameExpectation<typeof resolveSum>(
    'resolveSum', resolveSum, 3, [1, 2], [3]
)
testEachResolvedPromiseAgainstSameResolvedPromise<typeof resolveSum>(
    'resolveSum', resolveSum, Promise.resolve(3), [1, 2]
)
testEachRejectedPromiseAgainstSameExpectation<typeof reject>(
    'reject', reject, new Error('fail'), [1], [1, 2]
)
testEachRejectedPromiseAgainstSameResolvedPromise<typeof reject>(
    'reject', reject, Promise.resolve(new Error('fail')), [1]
)
