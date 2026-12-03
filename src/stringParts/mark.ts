// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module stringParts/mark */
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
import type {StringMarkOptions} from '../type'

import {MAXIMAL_NUMBER_OF_ITERATIONS} from '../context'
import {format} from './formatting'
// endregion
/**
 * Finds the string match of a given query in a given target text by applying a
 * given normalization function to target and query.
 * @param target - Target to search in.
 * @param query - Search string to search for.
 * @param normalizer - Function to use as normalization for queries and search
 * targets.
 * @param skipTagDelimitedParts - Indicates whether to, for example, ignore
 * html tags via "['<', '>']" (the default).
 * @returns Start and end index of matching range.
 */
export const findNormalizedMatchRange = (
    target: string,
    query: RegExp | string,
    normalizer = <T extends RegExp | string>(value: T): T =>
        typeof value === 'string' ? value.trim().toLowerCase() as T : value,
    skipTagDelimitedParts: null | [string, string] = ['<', '>']
): Array<number> | null => {
    const normalizedQuery: RegExp | string = normalizer(query)
    let stringNormalizedQuery: string
    if (typeof normalizedQuery === 'string')
        stringNormalizedQuery = normalizedQuery
    else {
        const match = target.match(normalizedQuery)
        stringNormalizedQuery = match ? match[0] : ''
    }
    if (!stringNormalizedQuery)
        return null

    const normalizedTarget: string = normalizer(target)
    if (!normalizedTarget)
        return null

    const stringTarget = typeof target === 'string' ?
        target :
        normalizedTarget

    let inTag = false
    for (let index = 0; index < stringTarget.length; index += 1) {
        if (inTag) {
            if (
                Array.isArray(skipTagDelimitedParts) &&
                stringTarget.charAt(index) === skipTagDelimitedParts[1]
            )
                inTag = false

            continue
        }

        if (
            Array.isArray(skipTagDelimitedParts) &&
            stringTarget.charAt(index) === skipTagDelimitedParts[0]
        ) {
            inTag = true

            continue
        }

        /*
            Skip positions the normalizer strips away (e.g. leading
            whitespace), so the reported match index aligns with the real
            character.
        */
        if (!normalizer(stringTarget.charAt(index)))
            continue

        if (normalizer(stringTarget.substring(index)).startsWith(
            stringNormalizedQuery
        )) {
            if (stringNormalizedQuery.length === 1)
                return [index, index + 1]

            for (
                let subIndex = stringTarget.length;
                subIndex > index;
                subIndex -= 1
            )
                if (!normalizer(stringTarget.substring(
                    index, subIndex
                )).startsWith(stringNormalizedQuery))
                    return [index, subIndex + 1]
        }
    }

    return null
}
/**
 * Wraps given mark strings in a given target with a given marker.
 * @param target - String to search in.
 * @param givenSearchWords - String or regular expression or array of those to
 * search for.
 * @param givenOptions - Defines highlighting behavior.
 * @param givenOptions.marker - HTML template string to mark.
 * @param givenOptions.normalizer - Pure normalization function to use before
 * searching for matches.
 * @param givenOptions.skipTagDelimitedParts - Indicates whether to, for
 * example, ignore html tags via "['<', '>']" (the default).
 * @returns Processed result.
 */
export const mark = (
    target: RegExp | string,
    givenSearchWords?: Array<RegExp | string> | RegExp | string,
    givenOptions: Partial<StringMarkOptions> = {}
): unknown => {
    if (
        typeof target === 'string' &&
        (
            Array.isArray(givenSearchWords) && givenSearchWords.length ||
            givenSearchWords instanceof RegExp ||
            typeof givenSearchWords === 'string' && givenSearchWords.length
        )
    ) {
        const options: StringMarkOptions = {
            marker: '<span class="tools-mark">{1}</span>',
            normalizer: <T extends RegExp | string>(value: T): T =>
                typeof value === 'string' ?
                    value.trim().toLowerCase() as T :
                    value,
            skipTagDelimitedParts: ['<', '>'],
            ...givenOptions
        }

        target = target.trim()
        const markedTarget: Array<unknown> = []

        const searchWords: Array<RegExp | string> =
            ([] as Array<RegExp | string>).concat(givenSearchWords)
        let index = 0
        for (const word of searchWords) {
            searchWords[index] = options.normalizer(word)

            index += 1
        }

        let restTarget: string = target
        let offset = 0
        /*
            Search for matches as long there is enough target text remaining to
            walk through.
        */
        for (
            let iteration = 0;
            iteration < MAXIMAL_NUMBER_OF_ITERATIONS.value;
            iteration++
        ) {
            let nearestRange: Array<number> | null = null
            let currentRange: Array<number> | null

            // Find the nearest next matching word.
            for (const word of searchWords) {
                currentRange = findNormalizedMatchRange(
                    restTarget,
                    word,
                    options.normalizer,
                    options.skipTagDelimitedParts
                )
                if (
                    currentRange &&
                    (!nearestRange || currentRange[0] < nearestRange[0])
                )
                    nearestRange = currentRange
            }

            if (nearestRange) {
                if (nearestRange[0] > 0)
                    markedTarget.push(
                        target.substring(offset, offset + nearestRange[0])
                    )
                markedTarget.push(
                    typeof options.marker === 'string' ?
                        format(
                            options.marker,
                            target.substring(
                                offset + nearestRange[0],
                                offset + nearestRange[1]
                            )
                        ) :
                        options.marker(
                            target.substring(
                                offset + nearestRange[0],
                                offset + nearestRange[1]
                            ),
                            markedTarget
                        )
                )

                offset += nearestRange[1]

                restTarget = target.substring(offset)
            } else {
                if (restTarget.length)
                    markedTarget.push(restTarget)

                break
            }
        }

        return typeof options.marker === 'string' ?
            markedTarget.join('') :
            markedTarget
    }

    return target
}
