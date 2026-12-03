// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/equals */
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
import type {CompareOptions, Mapping} from '../type'

import {CLASS_TO_TYPE_MAPPING} from '../constants'
import {isFunction, isPlainObject, isMap, isSet} from '../indicators'
import {isNotANumber} from '../number'
import {represent} from './represent'
// endregion
/**
 * Determine the internal JavaScript [[Class]] of an object.
 * @param value - Value to analyze.
 * @returns Name of determined type.
 */
export const determineType = (value?: unknown): string => {
    if ([null, undefined].includes(value as null))
        return String(value)

    const type: string = typeof value

    if (
        ['function', 'object'].includes(type) &&
        'toString' in (value as object)
    ) {
        const stringRepresentation =
            Object.prototype.toString.call(value)

        if (Object.prototype.hasOwnProperty.call(
            CLASS_TO_TYPE_MAPPING, stringRepresentation
        ))
            return CLASS_TO_TYPE_MAPPING[
                stringRepresentation as
                    keyof typeof CLASS_TO_TYPE_MAPPING
            ]
    }

    return type
}
/**
 * Returns true if given items are equal for given property list. If
 * property list isn't set all properties will be checked. All keys which
 * starts with one of the exception prefixes will be omitted.
 * @param firstValue - First object to compare.
 * @param secondValue - Second object to compare.
 * @param givenOptions - Options to define how to compare.
 * @param givenOptions.properties - Property names to check. Check all if
 * "null" is selected (default).
 * @param givenOptions.deep - Recursion depth negative values means
 * infinitely deep (default).
 * @param givenOptions.exceptionPrefixes - Property prefixes which
 * indicates properties to ignore.
 * @param givenOptions.ignoreFunctions - Indicates whether functions have
 * to be identical to interpret is as equal. If set to "true" two functions
 * will be assumed to be equal (default).
 * @param givenOptions.compareBlobs - Indicates whether binary data should
 * be converted to a base64 string to compare their content. Makes this
 * function asynchronous in browsers and potentially takes a lot of
 * resources.
 * @returns Value "true" if both objects are equal and "false" otherwise.
 * If "compareBlobs" is activated, and we're running in a browser like
 * environment and binary data is given, then a promise wrapping the
 * determined boolean values is returned.
 */
export const equals = (
    firstValue: unknown,
    secondValue: unknown,
    givenOptions: Partial<CompareOptions> = {}
): boolean | Promise<boolean | string> | string => {
    const options: CompareOptions = {
        compareBlobs: false,
        deep: -1,
        exceptionPrefixes: [],
        ignoreFunctions: true,
        properties: null,
        returnReasonIfNotEqual: false,
        ...givenOptions
    }

    if (
        options.ignoreFunctions &&
        isFunction(firstValue) && isFunction(secondValue) ||
        firstValue === secondValue ||
        isNotANumber(firstValue) && isNotANumber(secondValue) ||
        firstValue instanceof RegExp && secondValue instanceof RegExp &&
        firstValue.toString() === secondValue.toString() &&
        firstValue.flags.split('').sort().join('') ===
        secondValue.flags.split('').sort().join('') ||
        firstValue instanceof Date && secondValue instanceof Date &&
        (
            isNaN(firstValue.getTime()) &&
            isNaN(secondValue.getTime()) ||
            !isNaN(firstValue.getTime()) &&
            !isNaN(secondValue.getTime()) &&
            firstValue.getTime() === secondValue.getTime()
        ) ||
        options.compareBlobs &&
        eval('typeof Buffer') !== 'undefined' &&
        Object.prototype.hasOwnProperty.call(
            (eval('Buffer') as typeof Buffer), 'isBuffer'
        ) &&
        firstValue instanceof eval('Buffer') &&
        secondValue instanceof eval('Buffer') &&
        (firstValue as Buffer).toString('base64') ===
        (secondValue as Buffer).toString('base64')
    )
        return true

    if (
        options.compareBlobs &&
        typeof Blob !== 'undefined' &&
        firstValue instanceof Blob &&
        secondValue instanceof Blob
    )
        return new Promise<boolean | string>((
            resolve: (value: boolean | string) => void
        ): void => {
            const values: Array<ArrayBuffer | null | string> = []
            for (const value of [firstValue, secondValue]) {
                const fileReader: FileReader = new FileReader()
                fileReader.onload = (event: Event): void => {
                    if (event.target === null)
                        values.push(null)
                    else
                        values.push((event.target as FileReader).result)

                    if (values.length === 2)
                        if (values[0] === values[1])
                            resolve(true)
                        else
                            resolve(options.returnReasonIfNotEqual ?
                                `>>> Blob(${represent(values[0])})  !== ` +
                                `Blob(${represent(values[1])})` :
                                false
                            )
                }

                fileReader.readAsDataURL(value)
            }
        })

    if (
        isPlainObject(firstValue) &&
        isPlainObject(secondValue) &&
        !(firstValue instanceof RegExp || secondValue instanceof RegExp) ||
        Array.isArray(firstValue) &&
        Array.isArray(secondValue) &&
        firstValue.length === secondValue.length ||
        (
            (
                determineType(firstValue) === determineType(secondValue) &&
                ['map', 'set'].includes(determineType(firstValue))
            ) &&
            (firstValue as Set<unknown>).size ===
            (secondValue as Set<unknown>).size
        )
    ) {
        const promises: Array<Promise<boolean | string>> = []
        for (const [first, second] of [
            [firstValue, secondValue],
            [secondValue, firstValue]
        ]) {
            const firstIsArray: boolean = Array.isArray(first)
            if (
                firstIsArray &&
                (
                    !Array.isArray(second) ||
                    (first as Array<unknown>).length !==
                    (second as Array<unknown>).length
                )
            )
                return options.returnReasonIfNotEqual ? '.length' : false

            const firstIsMap = isMap(first)
            if (firstIsMap && (!isMap(second) || first.size !== second.size))
                return options.returnReasonIfNotEqual ? '.size' : false

            const firstIsSet = isSet(first)
            if (firstIsSet && (!isSet(second) || first.size !== second.size))
                return options.returnReasonIfNotEqual ? '.size' : false

            if (firstIsArray) {
                let index = 0
                for (const value of first as Array<unknown>) {
                    if (options.deep !== 0) {
                        const result: (
                            boolean | Promise<boolean | string> | string
                        ) = equals(
                            value,
                            (second as Array<unknown>)[index],
                            {...options, deep: options.deep - 1}
                        )

                        if (!result)
                            return false

                        const currentIndex: number = index

                        /**
                         * Prefixes a reason string of a nested comparison with
                         * the current array index.
                         * @param result - Result of the nested comparison.
                         * @returns The prefixed reason or given boolean
                         * result.
                         */
                        const determineResult = (
                            result: boolean | string
                        ): boolean | string =>
                            typeof result === 'string' ?
                                `[${String(currentIndex)}]` +
                                ({'[': '', '>': ' '}[result[0]] ?? '.') +
                                result :
                                result

                        if (Object.prototype.hasOwnProperty.call(
                            result, 'then'
                        ))
                            promises.push((
                                result as Promise<boolean | string>
                            ).then(determineResult))

                        if (typeof result === 'string')
                            return determineResult(result)
                    }

                    index += 1
                }
            } else if (firstIsMap) {
                for (const [key, value] of first)
                    if (options.deep !== 0) {
                        const result: (
                            boolean | Promise<boolean | string> | string
                        ) = equals(
                            value,
                            (second as Map<unknown, unknown>).get(key),
                            {...options, deep: options.deep - 1}
                        )

                        if (!result)
                            return false

                        /**
                         * Prefixes a reason string of a nested comparison with
                         * the current map key.
                         * @param result - Result of the nested comparison.
                         * @returns The prefixed reason or given boolean
                         * result.
                         */
                        const determineResult = (
                            result: boolean | string
                        ): boolean | string =>
                            typeof result === 'string' ?
                                `get(${represent(key)})` +
                                ({'[': '', '>': ' '}[result[0]] ?? '.') +
                                result :
                                result

                        if (Object.prototype.hasOwnProperty.call(
                            result, 'then'
                        ))
                            promises.push((
                                result as Promise<boolean | string>
                            ).then(determineResult))

                        if (typeof result === 'string')
                            return determineResult(result)
                    }
            } else if (firstIsSet) {
                for (const value of first)
                    if (options.deep !== 0) {
                        let equal = false
                        const subPromises: Array<Promise<boolean | string>> =
                            []
                        /*
                            NOTE: Check if their exists at least one being
                            equally.
                        */
                        for (const secondValue of second as Set<unknown>) {
                            const result: (
                                boolean | Promise<boolean | string> | string
                            ) = equals(
                                value,
                                secondValue,
                                {...options, deep: options.deep - 1}
                            )

                            if (typeof result === 'boolean') {
                                if (result) {
                                    equal = true
                                    break
                                }
                            } else
                                subPromises.push(
                                    result as Promise<boolean | string>
                                )
                        }

                        /**
                         * Converts whether a matching set item could be found
                         * into the comparison result.
                         * @param equal - Indicates whether a matching item was
                         * found.
                         * @returns "true" if found, otherwise a reason string
                         * or "false" depending on the "returnReasonIfNotEqual"
                         * option.
                         */
                        const determineResult = (
                            equal: boolean
                        ): boolean | string => equal ?
                            true :
                            options.returnReasonIfNotEqual ?
                                `>>> {-> ${represent(value)} not found}` :
                                false

                        if (equal)
                            /*
                                NOTE: We do not have to wait for promises to be
                                resolved when one match could be found.
                            */
                            continue

                        if (subPromises.length)
                            promises.push(new Promise<boolean | string>((
                                resolve: (value: boolean | string) => void
                            ) => {
                                Promise.all<boolean | string>(
                                    subPromises
                                ).then(
                                    (results: Array<boolean | string>) => {
                                        resolve(determineResult(
                                            results.some((result) => result)
                                        ))
                                    },
                                    () => {
                                        // Do nothing.
                                    }
                                )
                            }))

                        return determineResult(false)
                    }
            } else
                for (const [key, value] of Object.entries(
                    first as Mapping<unknown>
                )) {
                    if (
                        options.properties && !options.properties.includes(key)
                    )
                        break

                    let doBreak = false
                    for (const exceptionPrefix of options.exceptionPrefixes)
                        if (key.startsWith(exceptionPrefix)) {
                            doBreak = true
                            break
                        }

                    if (doBreak)
                        break

                    if (options.deep !== 0) {
                        const result: (
                            boolean | Promise<boolean | string> | string
                        ) = equals(
                            value,
                            (second as Mapping<unknown>)[key],
                            {...options, deep: options.deep - 1}
                        )

                        if (!result)
                            return false

                        /**
                         * Prefixes a reason string of a nested comparison with
                         * the current property key.
                         * @param result - Result of the nested comparison.
                         * @returns The prefixed reason or given boolean
                         * result.
                         */
                        const determineResult = (
                            result: boolean | string
                        ): boolean | string =>
                            typeof result === 'string' ?
                                (
                                    key +
                                    ({'[': '', '>': ' '}[result[0]] ?? '.') +
                                    result
                                ) :
                                result

                        if (Object.prototype.hasOwnProperty.call(
                            result, 'then'
                        ))
                            promises.push((
                                result as Promise<boolean | string>
                            ).then(determineResult))

                        if (typeof result === 'string')
                            return determineResult(result)
                    }
                }
        }

        if (promises.length)
            return new Promise<boolean | string>((
                resolve: (value: boolean | string) => void
            ): void => {
                Promise.all(promises).then(
                    (results: Array<boolean | string>): void => {
                        for (const result of results)
                            if (!result || typeof result === 'string') {
                                resolve(result)

                                break
                            }

                        resolve(true)
                    },
                    () => {
                        // Do nothing.
                    }
                )
            })

        return true
    }

    return options.returnReasonIfNotEqual ?
        `>>> ${represent(firstValue)} !== ${represent(secondValue)}` :
        false
}
