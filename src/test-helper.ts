// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module testHelper */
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
// region imports
import type {
    AnyFunction,
    FirstParameter,
    FunctionTestAgainstResolvedPromiseTuple,
    FunctionTestPromiseAgainstResolvedPromiseTuple,
    FunctionTestPromiseRejectionAgainstResolvedPromiseTuple,
    FunctionTestPromiseRejectionTuple,
    FunctionTestPromiseTuple,
    FunctionTestTuple,
    TestMatchers as Matchers,
    TestSymbol,
    ThenParameter,
    UnknownFunction
} from './type'

import {expect, test} from '@jest/globals'

import {represent} from './object'
// endregion
export const TEST_DEFINED_SYMBOL = Symbol.for('clientnodeTestHelperDefined')
export const TEST_THROW_SYMBOL = Symbol.for('clientnodeTestHelperThrow')
export const TEST_UNDEFINED_SYMBOL = Symbol.for('clientnodeTestHelperUndefined')
/**
 * Tests given result against given expectations. Respects special symbol
 * values.
 * @param givenResult - Target to compare expectation against.
 * @param expected - Expected result.
 * @param wrap - Indicates whether to wrap with an expect function call.
 * @returns Nothing or a promise resolving to nothing.
 */
export const expectExpectedType = <
    Type = unknown, Result extends Promise<void> | void = void
>(
        givenResult: Matchers<Result> | Result,
        expected: TestSymbol | Type,
        wrap = true
    ): Result => {
    const result: Matchers<Result> = wrap ?
        expect(givenResult as Result) as unknown as Matchers<Result> :
        givenResult as Matchers<Result>

    if (expected === TEST_DEFINED_SYMBOL)
        return result.toBeDefined()

    if (expected === TEST_UNDEFINED_SYMBOL)
        return result.not.toBeDefined()

    if (expected === TEST_THROW_SYMBOL)
        return result.toThrow()

    return result.toStrictEqual(expected)
}
// region generic runner
/**
 * Kind of outcome to check: The return value, the value a returned promise
 * resolves to or the reason a returned promise rejects with.
 */
export type TestOutcome = 'rejects' | 'resolves' | 'value'
/**
 * Registers test cases with given jest tester (like "test.each" or
 * "test.only.each").
 * @param tester - Underling testing function to use.
 * @param parameters - Variant specific parameters.
 */
type TestRunner = (
    tester: typeof test.each, ...parameters: Array<unknown>
) => void
/**
 * Checks the outcome of calling given function with given parameters against
 * given expected value.
 * @param callback - Function to test.
 * @param parameters - Parameters to call given function with.
 * @param expected - Expected outcome.
 * @param outcome - Kind of outcome to check.
 * @returns Nothing or a promise resolving when the check has finished.
 */
const checkOutcome = (
    callback: AnyFunction,
    parameters: Array<unknown>,
    expected: unknown,
    outcome: TestOutcome
): Promise<void> | void => {
    if (outcome === 'value') {
        expectExpectedType(
            (expected === TEST_THROW_SYMBOL ?
                () => callback(...parameters) as unknown :
                callback(...parameters)
            ) as Matchers<void> | void,
            expected
        )

        return
    }

    return expectExpectedType<unknown, Promise<void>>(
        expect(callback(...parameters))[outcome],
        expected,
        false
    )
}
/**
 * Creates a test case implementation checking given outcome. Given
 * expectations are awaited first if they are promises.
 * @param callback - Function to test.
 * @param outcome - Kind of outcome to check.
 * @param expectedIsPromise - Whether expectations are given as promises.
 * @returns Test case implementation taking the expectation and the
 * parameters to call given function with.
 */
const createCheck = (
    callback: AnyFunction, outcome: TestOutcome, expectedIsPromise: boolean
) =>
    expectedIsPromise ?
        async (
            expected: unknown, parameters: Array<unknown>
        ): Promise<void> => checkOutcome(
            callback, parameters, await expected, outcome
        ) :
        (expected: unknown, parameters: Array<unknown>): Promise<void> | void =>
            checkOutcome(callback, parameters, expected, outcome)
/**
 * Creates a runner for test sets consisting of the expected value followed
 * by the parameters to call the tested function with.
 * @param outcome - Kind of outcome to check.
 * @param expectedIsPromise - Whether expectations are given as promises.
 * @returns Created runner.
 */
const runEachTuple = (
    outcome: TestOutcome, expectedIsPromise: boolean
): TestRunner =>
    (tester, functionName, callback, ...functionTestTuple): void => {
        const check = createCheck(
            callback as AnyFunction, outcome, expectedIsPromise
        )

        tester(functionTestTuple as Array<Array<unknown>>)(
            `%p === ${functionName as string}(%p, ...)`,
            (expected: unknown, ...parameters: Array<unknown>) =>
                check(expected, parameters)
        )
    }
/**
 * Creates a runner for lists of parameters to call the tested function with
 * checked against the same expected value.
 * @param outcome - Kind of outcome to check.
 * @param expectedIsPromise - Whether the expectation is given as promise.
 * @returns Created runner.
 */
const runEachAgainstSameExpectation = (
    outcome: TestOutcome, expectedIsPromise: boolean
): TestRunner =>
    (
        tester, functionName, callback, expected, ...functionParameters
    ): void => {
        const check = createCheck(
            callback as AnyFunction, outcome, expectedIsPromise
        )

        tester(functionParameters as Array<Array<unknown>>)(
            `${represent(expected)} === ${functionName as string}(%p, ...)`,
            (...parameters: Array<unknown>) => check(expected, parameters)
        )
    }
/**
 * Creates a runner for single (first) parameters to call the tested function
 * with checked against the same expected value.
 * @param outcome - Kind of outcome to check.
 * @param expectedIsPromise - Whether the expectation is given as promise.
 * @returns Created runner.
 */
const runEachSingleParameterAgainstSameExpectation = (
    outcome: TestOutcome, expectedIsPromise: boolean
): TestRunner =>
    (tester, functionName, callback, expected, ...parameters): void => {
        const check = createCheck(
            callback as AnyFunction, outcome, expectedIsPromise
        )

        tester(parameters)(
            `${represent(expected)} === ${functionName as string}(%p)`,
            (parameter: unknown) => check(expected, [parameter])
        )
    }
/**
 * Creates a test helper function from given runner which additionally
 * provides "only" and "skip" variants like jest's "test" does.
 * @param run - Runner registering the test cases.
 * @returns Created test helper function.
 */
const createTestEachFunction = <Signature extends AnyFunction>(
    run: TestRunner
): Signature & {only: Signature, skip: Signature} => {
    /**
     * Creates a test helper function for given jest tester.
     * @param tester - Underling testing function to use.
     * @returns Created test helper function.
     */
    const bind = (tester: typeof test.each): Signature =>
        ((...parameters: Array<unknown>): void => {
            run(tester, ...parameters)
        }) as Signature

    return Object.assign(
        bind(test.each),
        {only: bind(test.only.each), skip: bind(test.skip.each)}
    )
}
// endregion
export type TestEach = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<FunctionTestTuple<FunctionType>>
) => void
/**
 * Tests each given test set (expected value follows by various list of
 * function parameters). It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEach =
    createTestEachFunction<TestEach>(runEachTuple('value', false))
export type TestEachAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<
        FunctionTestAgainstResolvedPromiseTuple<FunctionType>
    >
) => void
/**
 * Tests each given test set (promise resolving to expected value follows by
 * various list of function parameters). It respects function signature to
 * raise compile time errors if given test set does not match given function
 * signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEachAgainstResolvedPromise =
    createTestEachFunction<TestEachAgainstPromise>(
        runEachTuple('value', true)
    )
export type TestEachResolved = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<FunctionTestPromiseTuple<FunctionType>>
) => void
/**
 * Tests each given test set (expected value follows by various list of
 * function parameters). It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEachResolvedPromise =
    createTestEachFunction<TestEachResolved>(
        runEachTuple('resolves', false)
    )
export type TestEachResolvedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<
        FunctionTestPromiseAgainstResolvedPromiseTuple<FunctionType>
    >
) => void
/**
 * Tests each given test set (expected value follows by various list of
 * function parameters). It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEachResolvedPromiseAgainstResolvedPromise =
    createTestEachFunction<TestEachResolvedAgainstPromise>(
        runEachTuple('resolves', true)
    )
export type TestEachRejected = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<
        FunctionTestPromiseRejectionTuple<FunctionType>
    >
) => void
/**
 * Tests each given test set (expected value follows by various list of
 * function parameters). It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEachRejectedPromise =
    createTestEachFunction<TestEachRejected>(
        runEachTuple('rejects', false)
    )
export type TestEachRejectedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    ...functionTestTuple: Array<
        FunctionTestPromiseRejectionAgainstResolvedPromiseTuple<FunctionType>
    >
) => void
/**
 * Tests each given test set (expected value follows by various list of
 * function parameters). It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param functionTestTuple - Additional arrays of test sets to test given
 * function again.
 */
export const testEachRejectedPromiseAgainstResolvedPromise =
    createTestEachFunction<TestEachRejectedAgainstPromise>(
        runEachTuple('rejects', true)
    )
export type TestEachSingleParameter = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: ReturnType<FunctionType> | TestSymbol,
    ...parameters: Array<FirstParameter<FunctionType>>
) => void
/**
 * Tests each given single parameter against same given expected value. It
 * respects function signature to raise compile time errors if given test set
 * does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param parameters - Additional first parameters to test given function with.
 */
export const testEachSingleParameterAgainstSameExpectation =
    createTestEachFunction<TestEachSingleParameter>(
        runEachSingleParameterAgainstSameExpectation('value', false)
    )
export type TestEachSingleParameterResolved = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: TestSymbol | ThenParameter<ReturnType<FunctionType>>,
    ...parameters: Array<FirstParameter<FunctionType>>
) => void
/**
 * Tests each given single parameter against same given expected value. It
 * respects function signature to raise compile time errors if given test set
 * does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param parameters - Additional first parameters to test given function with.
 */
export const testEachResolvedPromiseWithSingleParameterAgainstSameExpectation =
    createTestEachFunction<TestEachSingleParameterResolved>(
        runEachSingleParameterAgainstSameExpectation('resolves', false)
    )
export type TestEachSingleParameterResolvedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Promise<TestSymbol | ThenParameter<ReturnType<FunctionType>>>,
    ...parameters: Array<FirstParameter<FunctionType>>
) => void
/**
 * Tests each given single parameter against same given promises resolving to
 * expected value. It respects function signature to raise compile time errors
 * if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Promise resolving to value to check each function call
 * return value against.
 * @param parameters - Additional first parameters to test given function with.
 */
export const
    testEachResolvedPromiseWithSingleParameterAgainstSameResolvedPromise =
        createTestEachFunction<TestEachSingleParameterResolvedAgainstPromise>(
            runEachSingleParameterAgainstSameExpectation('resolves', true)
        )
export type TestEachSingleParameterRejected = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Error | TestSymbol,
    ...parameters: Array<FirstParameter<FunctionType>>
) => void
/**
 * Tests each given single parameter against same given expected value. It
 * respects function signature to raise compile time errors if given test set
 * does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param parameters - Additional first parameters to test given function with.
 */
export const testEachRejectedPromiseWithSingleParameterAgainstSameExpectation =
    createTestEachFunction<TestEachSingleParameterRejected>(
        runEachSingleParameterAgainstSameExpectation('rejects', false)
    )
export type TestEachSingleParameterRejectedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Promise<Error | TestSymbol>,
    ...parameters: Array<FirstParameter<FunctionType>>
) => void
/**
 * Tests each given single parameter against same given expected value. It
 * respects function signature to raise compile time errors if given test set
 * does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param parameters - Additional first parameters to test given function with.
 */
export const
    testEachRejectedPromiseWithSingleParameterAgainstSameResolvedPromise =
        createTestEachFunction<TestEachSingleParameterRejectedAgainstPromise>(
            runEachSingleParameterAgainstSameExpectation('rejects', true)
        )
export type TestEachSameExpectation = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: ReturnType<FunctionType> | TestSymbol,
    ...functionParameters: Array<Parameters<FunctionType>>
) => void
/**
 * Tests each given test set (various list of function parameters) against same
 * given expected value. It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param functionParameters - Additional lists of parameters to test given
 * function again.
 */
export const testEachAgainstSameExpectation =
    createTestEachFunction<TestEachSameExpectation>(
        runEachAgainstSameExpectation('value', false)
    )
export type TestEachSameExpectationResolved = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: TestSymbol | ThenParameter<ReturnType<FunctionType>>,
    ...functionParameters: Array<Parameters<FunctionType>>
) => void
/**
 * Tests each given test set (various list of function parameters) against same
 * given expected value. It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param functionParameters - Additional lists of parameters to test given
 * function again.
 */
export const testEachResolvedPromiseAgainstSameExpectation =
    createTestEachFunction<TestEachSameExpectationResolved>(
        runEachAgainstSameExpectation('resolves', false)
    )
export type TestEachSameExpectationResolvedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Promise<TestSymbol | ThenParameter<ReturnType<FunctionType>>>,
    ...functionParameters: Array<Parameters<FunctionType>>
) => void
/**
 * Tests each given test set (various list of function parameters) against same
 * given promise resolving expected value. It respects function signature to
 * raise compile time errors if given test set does not match given function
 * signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Promise resolving to value to check each function call
 * return value against.
 * @param functionParameters - Additional lists of parameters to test given
 * function again.
 */
export const testEachResolvedPromiseAgainstSameResolvedPromise =
    createTestEachFunction<TestEachSameExpectationResolvedAgainstPromise>(
        runEachAgainstSameExpectation('resolves', true)
    )
export type TestEachSameExpectationRejected = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Error | TestSymbol,
    ...functionParameters: Array<Parameters<FunctionType>>
) => void
/**
 * Tests each given test set (various list of function parameters) against same
 * given expected value. It respects function signature to raise compile time
 * errors if given test set does not match given function signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Value to check each function call return value against.
 * @param functionParameters - Additional lists of parameters to test given
 * function again.
 */
export const testEachRejectedPromiseAgainstSameExpectation =
    createTestEachFunction<TestEachSameExpectationRejected>(
        runEachAgainstSameExpectation('rejects', false)
    )
export type TestEachSameExpectationRejectedAgainstPromise = <
    FunctionType extends AnyFunction = UnknownFunction
>(
    functionName: string,
    callback: FunctionType,
    expected: Promise<Error | TestSymbol>,
    ...functionParameters: Array<Parameters<FunctionType>>
) => void
/**
 * Tests each given test set (various list of function parameters) against same
 * given promise resolving expected value. It respects function signature to
 * raise compile time errors if given test set does not match given function
 * signature.
 * @param functionName - Function description to test.
 * @param callback - Function reference to test.
 * @param expected - Promise resolving to value to check each function call
 * return value against.
 * @param functionParameters - Additional lists of parameters to test given
 * function again.
 */
export const testEachRejectedPromiseAgainstSameResolvedPromise =
    createTestEachFunction<TestEachSameExpectationRejectedAgainstPromise>(
        runEachAgainstSameExpectation('rejects', true)
    )
