// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/represent */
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
import type {Mapping} from '../type'

import {isFunction, isMap, isSet, isNumeric} from '../indicators'
// endregion
/**
 * Represents given object as formatted string.
 * @param object - Object to represent.
 * @param maximumLengthOfLists - Maximum number of array item to render.
 * @param indention - String (usually whitespaces) to use as indention.
 * @param initialIndention - String (usually whitespaces) to use as
 * additional indention for the first object traversing level.
 * @param maximumNumberOfLevelsReachedIdentifier - Replacement for objects
 * which are out of specified bounds to traverse.
 * @param numberOfLevels - Specifies number of levels to traverse given
 * data structure.
 * @returns Representation string.
 */
export const represent = (
    object: unknown,
    maximumLengthOfLists = 30,
    indention = '    ',
    initialIndention = '',
    maximumNumberOfLevelsReachedIdentifier: number | string =
    '__maximum_number_of_levels_reached__',
    numberOfLevels = 8
): string => {
    if (numberOfLevels === 0)
        return String(maximumNumberOfLevelsReachedIdentifier)

    if (object === null)
        return 'null'

    if (object === undefined)
        return 'undefined'

    if (typeof object === 'string')
        return `"${object.replace(/\n/g, `\n${initialIndention}`)}"`

    if (isNumeric(object) || typeof object === 'boolean')
        return String(object)

    if (object instanceof Date)
        return object.toISOString()

    if (Array.isArray(object)) {
        let result = '['

        let firstSeen = false
        let counter = 1
        for (const item of object) {
            if (counter > maximumLengthOfLists) {
                result += `\n${initialIndention}...`
                break
            }

            if (firstSeen)
                result += ','

            result +=
                `\n${initialIndention}${indention}` +
                represent(
                    item,
                    maximumLengthOfLists,
                    indention,
                    `${initialIndention}${indention}`,
                    maximumNumberOfLevelsReachedIdentifier,
                    numberOfLevels - 1
                )

            firstSeen = true

            counter += 1
        }

        if (firstSeen)
            result += `\n${initialIndention}`

        result += ']'

        return result
    }

    if (isMap(object)) {
        let result = ''

        let firstSeen = false
        let counter = 1
        for (const [key, item] of object) {
            if (counter > maximumLengthOfLists) {
                result += `,\n${initialIndention}...`
                break
            }

            if (firstSeen)
                result += `,\n${initialIndention}${indention}`

            result +=
                represent(
                    key,
                    maximumLengthOfLists,
                    indention,
                    `${initialIndention}${indention}`,
                    maximumNumberOfLevelsReachedIdentifier,
                    numberOfLevels - 1
                ) +
                ' -> ' +
                represent(
                    item,
                    maximumLengthOfLists,
                    indention,
                    `${initialIndention}${indention}`,
                    maximumNumberOfLevelsReachedIdentifier,
                    numberOfLevels - 1
                )

            firstSeen = true

            counter += 1
        }

        if (!firstSeen)
            result = 'EmptyMap'

        return result
    }

    if (isSet(object)) {
        let result = '{'

        let firstSeen = false
        let counter = 1
        for (const item of object) {
            if (counter > maximumLengthOfLists) {
                result += `,\n${initialIndention}...`
                break
            }

            if (firstSeen)
                result += ','

            result +=
                `\n${initialIndention}${indention}` +
                represent(
                    item,
                    maximumLengthOfLists,
                    indention,
                    `${initialIndention}${indention}`,
                    maximumNumberOfLevelsReachedIdentifier,
                    numberOfLevels - 1
                )

            firstSeen = true

            counter += 1
        }

        if (firstSeen)
            result += `\n${initialIndention}}`
        else
            result = 'EmptySet'

        return result
    }

    if (isFunction(object))
        return '__function__'

    let result = '{'
    const keys: Array<string> = Object.getOwnPropertyNames(object).sort()
    let firstSeen = false
    let counter = 1
    for (const key of keys) {
        if (counter > maximumLengthOfLists) {
            result += `,\n${initialIndention}...`
            break
        }

        if (firstSeen)
            result += ','

        result +=
            `\n${initialIndention}${indention}${key}: ` +
            represent(
                (object as Mapping<unknown>)[key],
                maximumLengthOfLists,
                indention,
                `${initialIndention}${indention}`,
                maximumNumberOfLevelsReachedIdentifier,
                numberOfLevels - 1
            )

        firstSeen = true

        counter += 1
    }

    if (firstSeen)
        result += `\n${initialIndention}`

    result += '}'

    return result
}
/**
 * Sort given objects keys.
 * @param object - Object which keys should be sorted.
 * @returns Sorted list of given keys.
 */
export const sort = (object: unknown): Array<unknown> => {
    const keys: Array<unknown> = []

    if (Array.isArray(object))
        for (let index = 0; index < object.length; index++)
            keys.push(index)
    else if (typeof object === 'object')
        if (isMap(object))
            for (const keyValuePair of object)
                keys.push(keyValuePair[0])
        else if (object !== null)
            for (const key of Object.keys(object))
                keys.push(key)

    return keys.sort()
}
