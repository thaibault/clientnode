// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module stringParts/formatting */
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
import {globalContext} from '../context'
// endregion
export const FIX_ENCODING_ERROR_MAPPING = [
    ['Ã\\x84', 'Ä'],
    ['Ã\\x96', 'Ö'],
    ['Ã\\x9c', 'Ü'],
    ['Ã¤', 'ä'],
    ['Ã¶', 'ö'],
    ['Ã¼', 'ü'],

    ['\\x96', '-'],

    ['Ã©', 'é'],
    ['Ã¨', 'e'],

    ['Ã´', 'o'],

    ['Ã ', 'á'],
    ['Ã¸', 'ø'],

    ['Ã\\x9f', 'ß'],
    ['Ã', 'ß']
] as const
/**
 * Compresses given style attribute value.
 * @param styleValue - Style value to compress.
 * @returns The compressed value.
 */
export const compressStyleValue = (styleValue: string): string => {
    return styleValue
        .replace(/ *([:;]) */g, '$1')
        .replace(/ +/g, ' ')
        .replace(/^;+/, '')
        .replace(/;+$/, '')
        .trim()
}
/**
 * Decodes all html symbols in text nodes in a given html string.
 * @param htmlString - HTML string to decode.
 * @returns Decoded html string.
 */
export const decodeHTMLEntities = (htmlString: string): null | string => {
    if (globalContext.document) {
        const textareaDomNode =
            globalContext.document.createElement('textarea')
        textareaDomNode.innerHTML = htmlString

        return textareaDomNode.value
    }

    return null
}
/**
 * Fixes known encoding problems in given data.
 * @param data - To process.
 * @returns Processed data.
 */
export const fixKnownEncodingErrors = (data: string): string => {
    for (const [search, replacement] of FIX_ENCODING_ERROR_MAPPING)
        data = data.replace(new RegExp(search, 'g'), replacement)

    return data
}
/**
 * Performs a string formation. Replaces every placeholder "{i}" with the i'th
 * argument.
 * @param string - The string to format.
 * @param additionalArguments - Additional arguments are interpreted as
 * replacements for string formatting.
 * @returns The formatted string.
 */
export const format = (
    string: string, ...additionalArguments: Array<unknown>
): string => {
    additionalArguments.unshift(string)

    let index = 0
    for (const value of additionalArguments) {
        string = string.replace(
            new RegExp(`\\{${String(index)}\\}`, 'gm'), String(value)
        )

        index += 1
    }

    return string
}
/**
 * Calculates the edit (levenstein) distance between two given strings.
 * @param first - First string to compare.
 * @param second - Second string to compare.
 * @returns The distance as number.
 */
export const getEditDistance = (first: string, second: string): number => {
    /*
        Create empty edit distance matrix for all possible modifications of
        substrings of "first" to substrings of "second".
    */
    const distanceMatrix: Array<Array<number>> =
        Array(second.length + 1).fill(null).map((): Array<number> =>
            Array(first.length + 1).fill(null) as Array<number>
        )
    /*
        Fill the first row of the matrix.
        If this is the first row, then, we're transforming an empty string to
        "first". In this case the number of transformations equals to the size
        of the "first" substring.
    */
    for (let index = 0; index <= first.length; index++)
        distanceMatrix[0][index] = index
    /*
        Fill the first column of the matrix.
        If this is the first column, then we're transforming an empty string to
        "second".
        In this case the number of transformations equals to the size of the
        "second" substring.
    */
    for (let index = 0; index <= second.length; index++)
        distanceMatrix[index][0] = index

    for (let firstIndex = 1; firstIndex <= second.length; firstIndex++)
        for (
            let secondIndex = 1;
            secondIndex <= first.length;
            secondIndex++
        ) {
            const indicator: number =
                first[secondIndex - 1] === second[firstIndex - 1] ? 0 : 1
            distanceMatrix[firstIndex][secondIndex] = Math.min(
                // deletion
                distanceMatrix[firstIndex][secondIndex - 1] + 1,
                // insertion
                distanceMatrix[firstIndex - 1][secondIndex] + 1,
                // substitution
                distanceMatrix[firstIndex - 1][secondIndex - 1] + indicator
            )
        }

    return distanceMatrix[second.length][first.length]
}
/**
 * Abbreviates a given string if it excesses a given limit.
 * @param value - String to abbreviate.
 * @param limit - Maximum length of processed string.
 * @returns Abbreviated given string.
 */
export const limit = (value: string, limit = 100) => {
    if (value.length <= limit)
        return value

    const dots = '...'
    return value.substring(0, limit - dots.length) + dots
}
