// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module string */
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

import {determineType} from './object'
export * from './stringParts/formatting'
export * from './stringParts/casing'
export * from './stringParts/url'
export * from './stringParts/compilation'
export * from './stringParts/mark'
// endregion

/**
 * Converts a dom selector to a prefixed dom selector string.
 * @param selector - A dom node selector.
 * @param selectorPrefix - A dom node selector prefix to take into account.
 * @returns Returns given selector prefixed.
 */
export const normalizeDomNodeSelector = (
    selector: string, selectorPrefix = ''
): string => {
    let domNodeSelectorPrefix = ''
    if (selectorPrefix)
        domNodeSelectorPrefix = `${selectorPrefix} `
    if (!(
        selector.startsWith(domNodeSelectorPrefix) ||
        selector.trim().startsWith('<')
    ))
        selector = domNodeSelectorPrefix + selector

    return selector.trim()
}
/**
 * Normalizes a given phone number for automatic dialing or comparison.
 * @param value - Number to normalize.
 * @param dialable - Indicates whether the result should be dialed or
 * represented as lossless data.
 * @returns Normalized number.
 */
export const normalizePhoneNumber = (
    value: unknown, dialable = true
): string => {
    if (typeof value === 'string' || typeof value === 'number') {
        let normalizedValue: string = String(value).trim()

        // Normalize country code prefix.
        normalizedValue = normalizedValue.replace(/^[^0-9]*\+/, '00')

        // Remove alternate direct dial numbers.
        normalizedValue = normalizedValue.replace(
            /([0-9].*?) *(,|o[rd]?)\.? ?-?[0-9]+$/, '$1'
        )

        if (dialable)
            return normalizedValue.replace(/[^0-9]+/g, '')

        const separatorPattern = '(?:[ /\\-]+)'
        // Remove unneeded area code zero in brackets.
        normalizedValue = normalizedValue.replace(
            new RegExp(
                `^(.+?)${separatorPattern}?\\(0\\)${separatorPattern}?` +
                '(.+)$'
            ),
            '$1-$2'
        )
        // Remove unneeded area code brackets.
        normalizedValue = normalizedValue.replace(
            new RegExp(
                `^(.+?)${separatorPattern}?\\((.+)\\)` +
                `${separatorPattern}?(.+)$`
            ),
            '$1-$2-$3'
        )
        /*
            Remove separators that don't mark semantics:
            1: Country code
            2: Area code
            3: Number
        */
        let compiledPattern = new RegExp(
            `^(00[0-9]+)${separatorPattern}([0-9]+)${separatorPattern}` +
            '(.+)$'
        )

        if (compiledPattern.test(normalizedValue))
            // Country code and area code matched.
            normalizedValue = normalizedValue.replace(compiledPattern, (
                _match: string,
                countryCode: string,
                areaCode: string,
                number: string
            ): string =>
                `${countryCode}-${areaCode}-` +
                sliceAllExceptNumberAndLastSeparator(number)
            )
        else {
            /*
                One prefix code matched:
                1: Prefix code
                2: Number
            */
            compiledPattern = /^([0-9 ]+)[/-](.+)$/
            /**
             * Formats a prefix code match as prefix code without spaces
             * followed by the normalized number.
             * @param _match - Whole match (unused).
             * @param prefixCode - Matched prefix code.
             * @param number - Matched remaining number.
             * @returns The normalized phone number part.
             */
            const replacer = (
                _match: string, prefixCode: string, number: string
            ): string =>
                `${prefixCode.replace(/ +/, '')}-` +
                sliceAllExceptNumberAndLastSeparator(number)

            if (compiledPattern.test(normalizedValue))
                // Prefer "/" or "-" over " " as area code separator.
                normalizedValue =
                    normalizedValue.replace(compiledPattern, replacer)
            else
                normalizedValue = normalizedValue.replace(
                    new RegExp(`^([0-9]+)${separatorPattern}(.+)$`),
                    replacer
                )
        }

        return normalizedValue.replace(/[^0-9-]+/g, '').replace(/^-+$/, '')
    }

    return ''
}
/**
 * Normalizes a given zip code for automatic address processing.
 * @param value - Number to normalize.
 * @returns Normalized number.
 */
export const normalizeZipCode = (value: unknown): string => {
    if (typeof value === 'string' || typeof value === 'number')
        return String(value).trim().replace(
            /^([^0-9]*[a-zA-Z]-)?(.+)$/,
            (match: string, prefix?: string, code?: string) => {
                if (prefix)
                    prefix =
                        prefix
                            .substring(prefix.length - 2)
                            .charAt(0)
                            .toUpperCase() +
                        '-'
                return (
                    (prefix ?? '') +
                    (code ?? '').trim().replace(/[^0-9]+/g, '')
                )
            }
        )

    return ''
}
/**
 * Represents a given phone number. NOTE: Currently only support German phone
 * numbers.
 * @param value - Number to format.
 * @returns Formatted number.
 */
export const representPhoneNumber = (value: unknown): string => {
    if (['number', 'string'].includes(determineType(value)) && value) {
        // Represent country code and leading area code zero.
        let normalizedValue =
        // eslint-disable-next-line @typescript-eslint/no-base-to-string
            String(value).replace(/^(00|\+)([0-9]+)-([0-9-]+)$/, '+$2 (0) $3')

        // Add German country code if not exists.
        normalizedValue =
            normalizedValue.replace(/^0([1-9][0-9-]+)$/, '+49 (0) $1')
        // Separate area code from base number.
        normalizedValue =
            normalizedValue.replace(/^([^-]+)-([0-9-]+)$/, '$1 / $2')

        // Partition base number in one triple and tuples or tuples only.
        return normalizedValue.replace(
            /^(.*?)([0-9]+)(-?[0-9]*)$/,
            (
                _match: string, prefix: string, number: string, suffix: string
            ): string =>
                prefix +
                (
                    (number.length % 2 === 0) ?
                        number.replace(/([0-9]{2})/g, '$1 ') :
                        number.replace(
                            /^([0-9]{3})([0-9]+)$/,
                            (
                                _match: string, triple: string, rest: string
                            ): string =>
                                `${triple} ` +
                                rest.replace(/([0-9]{2})/g, '$1 ').trim()
                        ) + suffix
                ).trim()
        ).trim()
    }

    return ''
}
/**
 * Slices all none numbers but preserves last separator.
 * @param value - String to process.
 * @returns - Sliced given value.
 */
export const sliceAllExceptNumberAndLastSeparator = (value: string): string => {
    /*
        1: baseNumber
        2: directDialingNumberSuffix
    */
    const compiledPattern = /^(.*[0-9].*)-([0-9]+)$/
    if (compiledPattern.test(value))
        return value.replace(compiledPattern, (
            _match: string,
            baseNumber: string,
            directDialingNumberSuffix: string
        ): string =>
            `${baseNumber.replace(/[^0-9]+/g, '')}-` +
            directDialingNumberSuffix
        )

    return value.replace(/[^0-9]+/g, '')
}
