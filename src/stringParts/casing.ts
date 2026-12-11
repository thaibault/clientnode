// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module stringParts/casing */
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
import {ABBREVIATIONS, SPECIAL_REGEX_SEQUENCES} from '../constants'
// endregion
/**
 * Converts a camel-cased string to its delimited string version.
 * @param value - The string to format.
 * @param delimiter - Defines delimiter string.
 * @param abbreviations - Collection of shortcut words to represent uppercased.
 * @returns The formatted string.
 */
export const camelCaseToDelimited = (
    value: string,
    delimiter = '-',
    abbreviations: Array<string> | null = null
): string => {
    if (!abbreviations)
        abbreviations = ABBREVIATIONS

    const escapedDelimiter: string = maskForRegularExpression(delimiter)

    if (abbreviations.length) {
        let abbreviationPattern = ''
        for (const abbreviation of abbreviations) {
            if (abbreviationPattern)
                abbreviationPattern += '|'
            abbreviationPattern += abbreviation.toUpperCase()
        }

        value = value.replace(
            new RegExp(
                `(${abbreviationPattern})(${abbreviationPattern})`, 'g'
            ),
            `$1${delimiter}$2`
        )
    }

    value = value.replace(
        new RegExp(`([^${escapedDelimiter}])([A-Z][a-z]+)`, 'g'),
        `$1${delimiter}$2`
    )

    return value
        .replace(new RegExp('([a-z0-9])([A-Z])', 'g'), `$1${delimiter}$2`)
        .toLowerCase()
}
/**
 * Converts a string to its capitalized representation.
 * @param string - The string to format.
 * @returns The formatted string.
 */
export const capitalize = (string: string): string => {
    return string.charAt(0).toUpperCase() + string.substring(1)
}
/**
 * Converts a delimited string to its camel case representation.
 * @param value - The string to format.
 * @param delimiter - Delimiter string to use.
 * @param abbreviations - Collection of shortcut words to represent uppercased.
 * @param preserveWrongFormattedAbbreviations - If set to "True" wrong
 * formatted camel case abbreviations will be ignored.
 * @param removeMultipleDelimiter - Indicates whether a series of delimiter
 * should be consolidated.
 * @returns The formatted string.
 */
export const delimitedToCamelCase = (
    value: string,
    delimiter = '-',
    abbreviations: Array<string> | null = null,
    preserveWrongFormattedAbbreviations = false,
    removeMultipleDelimiter = false
): string => {
    let escapedDelimiter: string = maskForRegularExpression(delimiter)

    if (!abbreviations)
        abbreviations = ABBREVIATIONS
    let abbreviationPattern: string
    if (preserveWrongFormattedAbbreviations)
        abbreviationPattern = ABBREVIATIONS.join('|')
    else {
        abbreviationPattern = ''
        for (const abbreviation of abbreviations) {
            if (abbreviationPattern)
                abbreviationPattern += '|'
            abbreviationPattern +=
                `${capitalize(abbreviation)}|${abbreviation}`
        }
    }

    const stringStartsWithDelimiter: boolean = value.startsWith(delimiter)
    if (stringStartsWithDelimiter)
        value = value.substring(delimiter.length)

    value = value.replace(
        new RegExp(
            `(${escapedDelimiter})(${abbreviationPattern})` +
            `(${escapedDelimiter}|$)`,
            'g'
        ),
        (
            _fullMatch: string,
            before: string,
            abbreviation: string,
            after: string
        ): string => before + abbreviation.toUpperCase() + after
    )

    if (removeMultipleDelimiter)
        escapedDelimiter = `(?:${escapedDelimiter})+`

    value = value.replace(
        new RegExp(`${escapedDelimiter}([a-zA-Z0-9])`, 'g'),
        (_fullMatch: string, firstLetter: string): string =>
            firstLetter.toUpperCase()
    )

    if (stringStartsWithDelimiter)
        value = delimiter + value

    return value
}
/**
 * Translates a given string into the regular expression validated
 * representation.
 * @param value - String to convert.
 * @param excludeSymbols - Symbols not to escape.
 * @returns Converted string.
 */
export const escapeRegularExpressions = (
    value: string, excludeSymbols: Array<string> = []
): string => {
    // NOTE: This is only for performance improvements.
    if (
        value.length === 1 &&
        value !== '\\' &&
        !SPECIAL_REGEX_SEQUENCES.includes(value)
    )
        return value

    // The escape sequence must also be escaped; but at first.
    if (!excludeSymbols.includes('\\'))
        value = value.replace(/\\/g, '\\\\')

    for (const replace of SPECIAL_REGEX_SEQUENCES)
        if (!excludeSymbols.includes(replace))
            value = value.replace(
                new RegExp(`\\${replace}`, 'g'), `\\${replace}`)

    return value
}
/**
 * Converts a string to its lower case representation.
 * @param string - The string to format.
 * @returns The formatted string.
 */
export const lowerCase = (string: string): string => {
    return string.charAt(0).toLowerCase() + string.substring(1)
}
/**
 * Validates the current string for using in a regular expression pattern.
 * Special regular expression chars will be escaped.
 * @param value - The string to format.
 * @returns The formatted string.
 */
export const maskForRegularExpression = (value: string): string => {
    return value.replace(/([\\|.*$^+[\]()?\-{}])/g, '\\$1')
}
