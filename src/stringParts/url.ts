// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module stringParts/url */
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
import type {QueryParameters} from '../type'

import {globalContext} from '../context'
// endregion
/**
 * Appends a path selector to the given path if there isn't one yet.
 * @param path - The path for appending a selector.
 * @param pathSeparator - The selector for appending to a path.
 * @returns The appended path.
 */
export const addSeparatorToPath = (
    path: string, pathSeparator = '/'
): string => {
    path = path.trim()

    if (path.substring(path.length - 1) !== pathSeparator && path.length)
        return path + pathSeparator

    return path
}
/**
 * This method is intended for encoding *key* or *value* parts of a query
 * component. We need a custom method because "encodeURIComponent()" is too
 * aggressive and encodes stuff that doesn't have to be encoded per
 * "http://tools.ietf.org/html/rfc3986:".
 * @param url - URL to encode.
 * @param encodeSpaces - Indicates whether given url should encode
 * whitespaces as "+" or "%20".
 * @returns Encoded given url.
 */
export const encodeURIComponentExtended = (
    url: string, encodeSpaces = false
): string => {
    return encodeURIComponent(url)
        .replace(/%40/gi, '@')
        .replace(/%3A/gi, ':')
        .replace(/%24/g, '$')
        .replace(/%2C/gi, ',')
        .replace(/%20/g, encodeSpaces ? '%20' : '+')
}
/**
 * Extracts domain name from given url. If no explicit domain name given
 * current domain name will be assumed. If no parameter is given, the current
 * domain name will be determined.
 * @param url - The url to extract domain from.
 * @param fallback - The fallback host name if no one exits in given url
 * (default is current hostname).
 * @returns Extracted domain.
 */
export const getDomainName = (
    url: string = globalContext.location?.href || '',
    fallback: string = globalContext.location?.hostname || ''
): string => {
    const result: Array<string> | null =
        /^([a-z]*:?\/\/)?([^/]+?)(?::[0-9]+)?(?:\/.*|$)/i.exec(url)

    if (result && result.length > 2 && result[1] && result[2])
        return result[2]

    return fallback
}
/**
 * Extracts port number from given url. If no explicit port number is given
 * and no fallback is defined, the current port number will be assumed for local
 * links. For external links 80 will be assumed for http protocols and 443
 * for https protocols.
 * @param url - The url to extract port from.
 * @param fallback - Fallback port number if no explicit one was found.
 * Default is derived from the current protocol name.
 * @returns Extracted port number.
 */
export const getPortNumber = (
    url: string = globalContext.location?.href || '',
    fallback: null | number = globalContext.location?.port ?
        parseInt(globalContext.location.port) :
        null
): null | number => {
    const result: Array<string> | null =
        /^(?:[a-z]*:?\/\/[^/]+?)?[^/]+?:([0-9]+)/i.exec(url)

    if (result && result.length > 1)
        return parseInt(result[1], 10)

    if (fallback !== null)
        return fallback

    if (
        // NOTE: Would result in an endless loop:
        // serviceURLEquals(url, ...parameters) &&
        globalContext.location?.port &&
        parseInt(globalContext.location.port, 10)
    )
        return parseInt(globalContext.location.port, 10)

    return getProtocolName(url) === 'https' ? 443 : 80
}
/**
 * Extracts protocol name from given url. If no explicit url is given,
 * the current protocol will be assumed. If no parameter is given, the current
 * protocol number will be determined.
 * @param url - The url to extract protocol from.
 * @param fallback - Fallback port to use if no protocol exists in given
 * url (default is current protocol).
 * @returns Extracted protocol.
 */
export const getProtocolName = (
    url: string = globalContext.location?.href || '',
    fallback: string = (
        globalContext.location?.protocol &&
        globalContext.location.protocol.substring(
            0, globalContext.location.protocol.length - 1
        ) ||
        ''
    )
): string => {
    const result: Array<string> | null = /^([a-z]+):\/\//i.exec(url)

    if (result && result.length > 1 && result[1])
        return result[1]

    return fallback
}
/**
 * Read a page's GET URL variables and return them as an associative array
 * and preserves ordering.
 * @param keyToGet - If provided the corresponding value for a given key is
 * returned or full object otherwise.
 * @param allowDuplicates - Indicates whether to return arrays of values or
 * single values. If set to "false" (default) last values will overwrite
 * preceding values.
 * @param givenInput - An alternative input to the url search parameter. If
 * "#" is given, the complete current hashtag will be interpreted as url and
 * search parameter will be extracted from there. If "&" is given a classical
 * search parameter, and hash parameter will be taken in an account. If a
 * search string is given, this will be analyzed. The default is to take a
 * given search part into account.
 * @param subDelimiter - Defines which sequence indicates the start of
 * parameter in a hash part of the url.
 * @param hashedPathIndicator - If defined and given hash starts with this
 * indicator, given hash will be interpreted as a path containing search and
 * hash parts.
 * @param givenSearch - Search part to take into account defaults to
 * current url search part.
 * @param givenHash - Hash part to take into account defaults to current
 * url hash part.
 * @returns Returns the current get array or requested value. If the requested
 * key doesn't exist, "undefined" is returned.
 */
export const getURLParameter = (
    keyToGet: null | string = null,
    allowDuplicates = false,
    givenInput: null | string = null,
    subDelimiter = '$',
    hashedPathIndicator = '!',
    givenSearch: null | string = null,
    givenHash: null | string = globalContext.location?.hash ?? ''
): Array<string> | null | QueryParameters | string => {
    // region set search and hash
    let hash: string = givenHash ?? '#'
    let search = ''
    if (givenSearch)
        search = givenSearch
    else if (hashedPathIndicator && hash.startsWith(hashedPathIndicator)) {
        const subHashStartIndex: number = hash.indexOf('#')
        let pathAndSearch: string
        if (subHashStartIndex === -1) {
            pathAndSearch = hash.substring(hashedPathIndicator.length)
            hash = ''
        } else {
            pathAndSearch = hash.substring(
                hashedPathIndicator.length, subHashStartIndex
            )
            hash = hash.substring(subHashStartIndex)
        }
        const subSearchStartIndex: number = pathAndSearch.indexOf('?')
        if (subSearchStartIndex !== -1)
            search = pathAndSearch.substring(subSearchStartIndex)
    } else if (globalContext.location)
        search = globalContext.location.search || ''
    let input: string = givenInput ? givenInput : search
    // endregion
    // region determine data from search and hash if specified
    const both: boolean = input === '&'
    if (both || input === '#') {
        let decodedHash = ''
        try {
            decodedHash = decodeURIComponent(hash)
        } catch {
            // Continue regardless of an error.
        }
        const subDelimiterIndex: number = decodedHash.indexOf(subDelimiter)
        if (subDelimiterIndex === -1)
            input = ''
        else {
            input = decodedHash.substring(subDelimiterIndex)
            if (input.startsWith(subDelimiter))
                input = input.substring(subDelimiter.length)
        }
    } else if (input.startsWith('?'))
        input = input.substring('?'.length)
    let data: Array<string> = input ? input.split('&') : []
    search = search.substring('?'.length)
    if (both && search)
        data = data.concat(search.split('&'))
    // endregion
    // region construct data structure
    const parameters: QueryParameters = [] as unknown as QueryParameters
    for (let value of data) {
        const keyValuePair: Array<string> = value.split('=')
        let key: string
        try {
            key = decodeURIComponent(keyValuePair[0])
        } catch {
            key = ''
        }
        try {
            value = decodeURIComponent(keyValuePair[1])
        } catch {
            value = ''
        }

        parameters.push(key)
        if (allowDuplicates)
            if (
                Object.prototype.hasOwnProperty.call(parameters, key) &&
                Array.isArray(parameters[key])
            )
                (parameters[key] as Array<string>).push(value)
            else
                parameters[key] = [value]
        else
            parameters[key] = value
    }
    // endregion

    if (keyToGet) {
        if (Object.prototype.hasOwnProperty.call(parameters, keyToGet))
            return parameters[keyToGet]

        return null
    }

    return parameters
}
/**
 * Checks if a given path has given path prefix.
 * @param prefix - Path prefix to search for.
 * @param path - Path to search in.
 * @param separator - Delimiter to use in a path (default is the posix
 * conform slash).
 * @returns Value "true" if given prefix occurs and "false" otherwise.
 */
export const hasPathPrefix = (
    prefix: unknown = '/admin',
    path: string = globalContext.location?.pathname || '',
    separator = '/'
): boolean => {
    if (typeof prefix === 'string') {
        if (!prefix.endsWith(separator))
            prefix += separator

        return (
            path ===
            prefix.substring(0, prefix.length - separator.length) ||
            path.startsWith(prefix)
        )
    }

    return false
}
/**
 * Normalized given website url.
 * @param givenURL - Uniform resource locator to normalize.
 * @returns Normalized result.
 */
export const normalizeURL = (givenURL: unknown): string => {
    if (typeof givenURL === 'string') {
        const url = givenURL.replace(/^:?\/+/, '').replace(/\/+$/, '').trim()

        if (url.startsWith('http'))
            return url

        return `http://${url}`
    }

    return ''
}
/**
 * Represents given website url.
 * @param url - Uniform resource locator to represent.
 * @returns Represented result.
 */
export const representURL = (url: unknown): string => {
    if (typeof url === 'string')
        return url
            .replace(/^(https?)?:?\/+/, '')
            .replace(/\/+$/, '')
            .trim()

    return ''
}
/**
 * Checks if given url points to another "service" than the second given url.
 * If no second given url is provided, the current url will be assumed.
 * @param url - URL to check against second url.
 * @param referenceURL - URL to check against first url.
 * @returns Returns "true" if given first url has same domain as given
 * second (or current).
 */
export const serviceURLEquals = (
    url: string, referenceURL: string = globalContext.location?.href || ''
): boolean => {
    const domain: string = getDomainName(url, '')
    const protocol: string = getProtocolName(url, '')
    const port: null | number = getPortNumber(url)

    return (
        (domain === '' || domain === getDomainName(referenceURL)) &&
        (protocol === '' || protocol === getProtocolName(referenceURL)) &&
        (port === null || port === getPortNumber(referenceURL))
    )
}
