// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/evaluation */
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
// region imports
import type {
    EvaluateDynamicDataOptions,
    Mapping,
    ProxyType,
    RecursiveAsyncEvaluateable,
    RecursiveEvaluateable,
    UnknownFunction
} from '../type'

import {isObject, isPlainObject, isProxy} from '../indicators'
import {evaluateOrThrowError} from '../string'
// endregion
/**
 * Searches for indicating keys and replaces that data with corresponding
 * evaluated and promise resolved value.
 * @param data - Given mapping to resolve.
 * @param givenOptions - Options to configure evaluation.
 * @param givenOptions.scope - Scope to use evaluate again.
 * @param givenOptions.selfReferenceName - Name to use for reference to given
 * object.
 * @param givenOptions.expressionIndicatorKey - Indicator property name to mark
 * a value to evaluate.
 * @param givenOptions.executionIndicatorKey - Indicator property name to mark
 * a value to evaluate.
 * @returns Evaluated given mapping.
 */
export const evaluateAsyncDynamicData = async <Type = unknown>(
    data: null | RecursiveAsyncEvaluateable<Type>,
    givenOptions: Partial<EvaluateDynamicDataOptions> = {}
): Promise<Type> => {
    const options = {
        scope: {},
        selfReferenceName: 'self',
        expressionIndicatorKey: '__async_evaluate__',
        executionIndicatorKey: '__async_execute__',
        ...givenOptions
    }

    if (!isObject(data))
        return data as unknown as Type

    if (!(options.selfReferenceName in options.scope))
        options.scope[options.selfReferenceName] = data

    const result: Type = data as Type

    if (Array.isArray(data)) {
        let index = 0
        for (const item of data) {
            (result as Array<unknown>)[index] = await evaluateAsyncDynamicData(
                item as null | RecursiveAsyncEvaluateable<Type>, options
            )
            index += 1
        }

        return result
    }

    for (const [key, value] of Object.entries(data)) {
        if ([
            options.expressionIndicatorKey, options.executionIndicatorKey
        ].includes(key))
            return await evaluateOrThrowError(
                value as string,
                {
                    scope: options.scope,
                    async: true,
                    execute: key === options.executionIndicatorKey
                }
            )

        ;(result as Mapping<unknown>)[key] = await evaluateAsyncDynamicData(
            value as null | RecursiveAsyncEvaluateable<Type>, options
        )
    }

    return result
}
/**
 * Wraps given data structure into proxies recursively to evaluate and resolve
 * each get request to data having an object with indicating keys and replaces
 * that object with corresponding evaluated values. All nested objects are
 * wrapped with a proxy to resolve chains of referencing expressions as well.
 * @param object - Given mapping to resolve.
 * @param givenOptions - Options to configure evaluation.
 * @param givenOptions.scope - Scope to use evaluate again.
 * @param givenOptions.selfReferenceName - Name to use for reference to given
 * object.
 * @param givenOptions.expressionIndicatorKey - Indicator property name to mark
 * a value to evaluate.
 * @param givenOptions.executionIndicatorKey - Indicator property name to mark
 * a value to evaluate.
 * @returns Evaluated given mapping.
 */
export const evaluateDynamicData = <Type = unknown>(
    object: null | RecursiveEvaluateable<Type>,
    givenOptions: Partial<EvaluateDynamicDataOptions> = {}
): Type => {
    const options = {
        scope: {},
        selfReferenceName: 'self',
        expressionIndicatorKey: '__evaluate__',
        executionIndicatorKey: '__execute__',
        ...givenOptions
    }

    if (typeof object !== 'object' || object === null)
        return object as unknown as Type

    if (!(options.selfReferenceName in options.scope))
        options.scope[options.selfReferenceName] = object

    /**
     * Evaluates given code within the configured scope.
     * @param code - Code to evaluate.
     * @param type - Indicator key determining whether to evaluate an
     * expression or execute statements.
     * @returns The evaluation result.
     */
    const internalEvaluateAndThrowError = (
        code: string, type: string = options.expressionIndicatorKey
    ): Type =>
        evaluateOrThrowError<Type>(
            code,
            {
                scope: options.scope,
                async: false,
                execute: type === options.executionIndicatorKey
            }
        )

    /**
     * Recursively wraps all nested objects holding an expression or execution
     * indicator key into proxies evaluating them lazily on access.
     * @param data - Data to traverse.
     * @param visited - Already traversed objects. Needed since given data may
     * reference the same object multiple times (it is a graph not a tree).
     * @returns Given data with proxied values.
     */
    const addProxyRecursively = (
        data: unknown, visited = new WeakSet<object>()
    ): unknown => {
        if (
            typeof data !== 'object' ||
            data === null ||
            typeof Proxy === 'undefined' ||
            visited.has(data)
        )
            return data

        visited.add(data)

        for (const [key, givenValue] of Object.entries(data))
            /*
                NOTE: Already wrapped values (e.g. shared objects referenced
                multiple times) must not be wrapped again. Traversing them
                would trigger their "ownKeys" trap (evaluation) and nesting
                proxies leads to endless resolving recursions.
            */
            if (
                key !== '__target__' &&
                isObject(givenValue) &&
                !isProxy(givenValue)
            ) {
                const value: unknown = givenValue

                addProxyRecursively(value, visited)
                // NOTE: We only wrap needed objects for performance reasons.
                if (
                    Object.prototype.hasOwnProperty.call(
                        value, options.expressionIndicatorKey
                    ) ||
                    Object.prototype.hasOwnProperty.call(
                        value, options.executionIndicatorKey
                    )
                ) {
                    const backup: Mapping<unknown> =
                        value as Mapping<unknown>
                    (data as Mapping<ProxyType>)[key] = new Proxy(
                        value as Record<string | symbol, unknown>,
                        {
                            get: (
                                target: Record<string | symbol, unknown>,
                                key: string | symbol
                            ): unknown => {
                                if (key === '__target__')
                                    return target

                                if (key === 'hasOwnProperty')
                                    /*
                                        eslint-disable
                                        @typescript-eslint/unbound-method
                                    */
                                    return target[key]
                                    /*
                                        eslint-enable
                                        @typescript-eslint/unbound-method
                                    */

                                /*
                                    NOTE: Very complicated section, do only
                                    changes while having good tests.
                                */
                                for (const type of [
                                    options.expressionIndicatorKey,
                                    options.executionIndicatorKey
                                ])
                                    if (
                                        key === type &&
                                        typeof target[key] === 'string'
                                    )
                                        return resolve(
                                            internalEvaluateAndThrowError(
                                                target[key], type
                                            )
                                        )

                                const resolvedTarget: unknown = resolve(target)
                                if (key === 'toString') {
                                    const result: Mapping<UnknownFunction> =
                                        internalEvaluateAndThrowError(
                                            resolvedTarget as string
                                        ) as Mapping<UnknownFunction>

                                    return result[key].bind(result)
                                }

                                if (typeof key !== 'string') {
                                    const result =
                                        internalEvaluateAndThrowError(
                                            resolvedTarget as string
                                        ) as Record<symbol, unknown>

                                    if ((
                                        result[key] as null | UnknownFunction
                                    )?.bind)
                                        return (
                                            result[key] as UnknownFunction
                                        ).bind(result)

                                    return result[key]
                                }

                                for (const type of [
                                    options.expressionIndicatorKey,
                                    options.executionIndicatorKey
                                ])
                                    if (Object.prototype.hasOwnProperty
                                        .call(target, type)
                                    ) {
                                        const result: Mapping<unknown> =
                                            internalEvaluateAndThrowError(
                                                target[type] as string, type
                                            ) as Mapping<unknown>
                                        /*
                                            NOTE: Resolving the whole
                                            evaluated result could re-enter
                                            the currently running evaluation
                                            (cyclic references between
                                            dynamic values) so only the
                                            accessed value gets resolved.
                                        */
                                        const value: unknown =
                                            resolve(result[key])

                                        if ((
                                            value as null | UnknownFunction
                                        )?.bind)
                                            return (value as UnknownFunction)
                                                .bind(result)

                                        return value
                                    }

                                return (
                                    resolvedTarget as Mapping<unknown>
                                )[key]
                                // End of complicated stuff.
                            },
                            ownKeys: (
                                target: Mapping<unknown>
                            ): Array<string> => {
                                for (const type of [
                                    options.expressionIndicatorKey,
                                    options.executionIndicatorKey
                                ])
                                    if (Object.prototype.hasOwnProperty
                                        .call(target, type)
                                    )
                                        return Object.getOwnPropertyNames(
                                            resolve(
                                                internalEvaluateAndThrowError(
                                                    target[type] as string,
                                                    type
                                                )
                                            )
                                        )

                                return Object.getOwnPropertyNames(target)
                            }
                        }
                    ) as ProxyType

                    /*
                        NOTE: Known proxy polyfills does not provide the
                        "__target__" api.
                    */
                    if (!(data as Mapping<ProxyType>)[key].__target__)
                        (data as Mapping<ProxyType>)[key].__target__ =
                            backup
                }
            }

        return data
    }

    /**
     * Recursively replaces given data by its evaluated values. Proxies return
     * their raw indicator value and indicator objects are evaluated directly
     * if proxies are not supported.
     * @param data - Data to resolve.
     * @returns The resolved data.
     */
    const resolve = (data: unknown): unknown => {
        if (isObject(data)) {
            if (isProxy(data)) {
                // NOTE: We have to skip "ownKeys" proxy trap here.
                for (const type of [
                    options.expressionIndicatorKey,
                    options.executionIndicatorKey
                ])
                    if (Object.prototype.hasOwnProperty.call(data, type))
                        return (data as Mapping<unknown>)[type]

                data = data.__target__
            }

            for (const [key, value] of Object.entries(
                data as Mapping<unknown>
            )) {
                if ([
                    options.expressionIndicatorKey,
                    options.executionIndicatorKey
                ].includes(key)) {
                    if (typeof Proxy === 'undefined')
                        return resolve(
                            internalEvaluateAndThrowError(value as string)
                        )

                    return value
                }

                (data as Mapping<unknown>)[key] = resolve(value)
            }
        }

        return data
    }

    options.scope.resolve = resolve
    /**
     * Recursively replaces nested proxies by their original "__target__"
     * objects.
     * @param data - Data to traverse.
     * @returns Given data without proxies.
     */
    const removeProxyRecursively = (data: unknown): unknown => {
        if (isObject(data))
            for (const [key, value] of Object.entries(data))
                if (
                    key !== '__target__' &&
                    value !== null &&
                    ['function', 'undefined'].includes(typeof value)
                ) {
                    const target: unknown =
                        (value as {__target__: unknown}).__target__
                    if (typeof target !== 'undefined')
                        data[key] = target
                    removeProxyRecursively(value)
                }

        return data
    }

    if (Object.prototype.hasOwnProperty.call(
        object, options.expressionIndicatorKey
    ))
        return internalEvaluateAndThrowError(object[
            options.expressionIndicatorKey as keyof RecursiveEvaluateable<Type>
        ])
    else if (Object.prototype.hasOwnProperty.call(
        object, options.executionIndicatorKey
    ))
        return internalEvaluateAndThrowError(
            object[options.executionIndicatorKey as
                keyof RecursiveEvaluateable<Type>],
            options.executionIndicatorKey
        )

    return removeProxyRecursively(resolve(addProxyRecursively(object))) as Type
}
/**
 * Removes properties in objects where a dynamic indicator lives.
 * @param data - Object to traverse recursively.
 * @param expressionIndicators - Property key to remove.
 * @returns Given object with removed properties.
 */
export const removeKeysInEvaluation = <
    T extends Mapping<unknown> = Mapping<unknown>
>(
        data: T,
        expressionIndicators: Array<string> = ['__evaluate__', '__execute__']
    ): T => {
    for (const [key, value] of Object.entries(data))
        if (
            !expressionIndicators.includes(key) &&
            expressionIndicators.some((name: string): boolean =>
                Object.prototype.hasOwnProperty.call(data, name)
            )
        )
            delete (data as unknown as Mapping<unknown>)[key]
        else if (isPlainObject(value))
            removeKeysInEvaluation(value, expressionIndicators)

    return data
}
