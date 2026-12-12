// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/copy */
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
import type {Mapping, ValueOf} from '../type'

import {VALUE_COPY_SYMBOL} from '../constants'
import {isObject} from '../indicators'
import {represent} from './represent'
// endregion
/* eslint-disable jsdoc/require-description-complete-sentence */
/**
 * Copies given object (of any type) into optionally given destination.
 * @param source - Object to copy.
 * @param copyBlobs - Determines whether to copy blobs as well.
 * @param recursionLimit - Specifies how deep we should traverse into given
 * object recursively.
 * @param recursionEndValue - Indicates which value to use for recursion ends.
 * Usually a reference to corresponding source value will be used.
 * @param destination - Target to copy source to.
 * @param cyclic - Indicates whether known sub structures should be copied or
 * referenced (if "true" endless loops can occur if source has cyclic
 * structures).
 * @param knownReferences - Used to avoid traversing loops and not to copy
 * references e.g. to objects not to copy (e.g. symbol polyfills).
 * @param recursionLevel - Internally used to track current recursion level in
 * given source data structure.
 * @param copies - Internally used to map sources currently being copied to
 * their copies (to keep cyclic references within the copy).
 * @returns Value "true" if both objects are equal and "false" otherwise.
 */
export const copy = <Type = unknown>(
    source: Type,
    copyBlobs = false,
    recursionLimit = -1,
    recursionEndValue: unknown = VALUE_COPY_SYMBOL,
    destination: null | Type = null,
    cyclic = false,
    knownReferences: Array<unknown> = [],
    recursionLevel = 0,
    copies: Map<unknown, unknown> = new Map()
): Type => {
    /* eslint-enable jsdoc/require-description-complete-sentence */
    if (isObject(source))
        if (destination) {
            if (source === destination)
                throw new Error(
                    `Can't copy because source and destination are ` +
                    'identical.'
                )

            const trackCopy =
                !cyclic &&
                ![undefined, null].includes(source as unknown as null)
            if (trackCopy) {
                // NOTE: Given known references should not be copied.
                if (knownReferences.includes(source))
                    return source

                /*
                    NOTE: Sources currently being copied (further up in the
                    recursion stack) are cyclic references and get
                    referenced by their copy. Shared but non-cyclic sources
                    are copied independently for each occurrence to avoid
                    unexpected aliasing in the copy (e.g. modifying one
                    occurrence via "extend" would modify all others).
                */
                if (copies.has(source))
                    return copies.get(source) as Type

                copies.set(source, destination)
            }

            /**
             * Copies given nested value one recursion level deeper and
             * remembers it as known reference. Returns given value or the
             * recursion end value if the recursion limit is reached.
             * @param value - Value to copy.
             * @returns The copied value.
             */
            const copyValue = <V>(value: V): null | V => {
                if (
                    recursionLimit !== -1 &&
                    recursionLimit < recursionLevel + 1
                )
                    return recursionEndValue === VALUE_COPY_SYMBOL ?
                        value :
                        recursionEndValue as null | V

                return copy(
                    value,
                    copyBlobs,
                    recursionLimit,
                    recursionEndValue,
                    null,
                    cyclic,
                    knownReferences,
                    recursionLevel + 1,
                    copies
                )
            }

            if (Array.isArray(source))
                for (const item of source)
                    (destination as unknown as Array<unknown>)
                        .push(copyValue(item))
            else if (source instanceof Map)
                for (const [key, value] of source)
                    (destination as unknown as Map<unknown, unknown>)
                        .set(key, copyValue(value))
            else if (source instanceof Set)
                for (const value of source)
                    (destination as unknown as Set<unknown>)
                        .add(copyValue(value))
            else
                for (const [key, value] of Object.entries(source))
                    try {
                        (destination as Mapping<ValueOf<Type>>)[key] =
                            copyValue(value as ValueOf<Type>) as ValueOf<Type>
                    } catch (error) {
                        throw new Error(
                            'Failed to copy property value object "' +
                            `${key}": ${represent(error)}`,
                            {cause: error}
                        )
                    }

            if (trackCopy)
                copies.delete(source)
        } else {
            if (Array.isArray(source))
                return copy(
                    source,
                    copyBlobs,
                    recursionLimit,
                    recursionEndValue,
                    ([] as unknown as Type),
                    cyclic,
                    knownReferences,
                    recursionLevel,
                    copies
                )

            if (source instanceof Map)
                return copy(
                    source,
                    copyBlobs,
                    recursionLimit,
                    recursionEndValue,
                    (new Map() as unknown as Type),
                    cyclic,
                    knownReferences,
                    recursionLevel,
                    copies
                )

            if (source instanceof Set)
                return copy(
                    source,
                    copyBlobs,
                    recursionLimit,
                    recursionEndValue,
                    (new Set() as unknown as Type),
                    cyclic,
                    knownReferences,
                    recursionLevel,
                    copies
                )

            if (source instanceof Date)
                return new Date(source.getTime()) as unknown as Type

            if (source instanceof RegExp) {
                const modifier = /[^/]*$/.exec(source.toString())
                destination = new RegExp(
                    source.source,
                    modifier ? modifier[0] : undefined
                ) as unknown as Type
                (destination as unknown as RegExp).lastIndex =
                    source.lastIndex

                return destination
            }

            if (typeof Blob !== 'undefined' && source instanceof Blob)
                return copyBlobs ?
                    source.slice(0, source.size, source.type) as
                        unknown as
                        Type :
                    source

            return copy(
                source,
                copyBlobs,
                recursionLimit,
                recursionEndValue,
                ({} as unknown as Type),
                cyclic,
                knownReferences,
                recursionLevel,
                copies
            )
        }

    return destination || source
}
