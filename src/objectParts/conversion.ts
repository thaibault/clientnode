// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/conversion */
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
import type {Mapping, PlainObject, ValueOf} from '../type'

import {isObject, isPlainObject, isMap, isSet} from '../indicators'
import {escapeRegularExpressions} from '../string'
// endregion
/**
 * Converts given object into its serialized JSON representation by
 * replacing circular references with a given provided value.
 *
 * This method traverses given object recursively and tracks of seen and
 * already serialized structures to reuse generated strings or mark a
 * circular reference.
 * @param object - Object to serialize.
 * @param determineCircularReferenceValue - Callback to create a fallback
 * value depending on given redundant value.
 * @param numberOfSpaces - Number of spaces to use for string formatting.
 * @returns The formatted JSON string.
 */
export const convertCircularObjectToJSON = (
    object: unknown,
    determineCircularReferenceValue: ((
        serializedValue: unknown,
        key: null | string,
        value: unknown,
        seenObjects: Map<unknown, unknown>
    ) => unknown) = (serializedValue: unknown): unknown =>
        serializedValue ?? '__circularReference__',
    numberOfSpaces = 0
): ReturnType<typeof JSON.stringify> | undefined => {
    const seenObjects: Map<unknown, unknown> = new Map<unknown, unknown>()

    /**
     * Serializes given object while tracking already seen objects.
     * @param object - Object to serialize.
     * @returns The JSON string.
     */
    const stringifier = (object: unknown): string => {
        /**
         * Replaces already seen objects by the determined circular reference
         * value and recursively converts all other objects, remembering their
         * serialized result.
         * @param key - Key of the current value or "null" for array items.
         * @param value - Value to replace.
         * @returns The value to serialize.
         */
        const replacer = (key: null | string, value: unknown): unknown => {
            if (isObject(value)) {
                if (seenObjects.has(value))
                    return determineCircularReferenceValue(
                        seenObjects.get(value) ?? null,
                        key,
                        value,
                        seenObjects
                    )

                // NOTE: Set before traversing deeper to detect cycles.
                seenObjects.set(value, null)

                let result: Array<unknown> | Mapping<unknown>
                if (Array.isArray(value)) {
                    result = []
                    for (const item of value)
                        result.push(replacer(null, item))
                } else {
                    result = {}
                    for (const [name, subValue] of Object.entries(value))
                        result[name] = replacer(name, subValue)
                }

                seenObjects.set(value, result)

                return result
            }

            return value
        }

        return JSON.stringify(object, replacer, numberOfSpaces)
    }

    return stringifier(object)
}
/**
 * Converts given map and all nested found maps objects to corresponding
 * object.
 * @param object - Map to convert to.
 * @param deep - Indicates whether to perform a recursive conversion.
 * @returns Given map as object.
 */
export const convertMapToPlainObject = (
    object: unknown, deep = true
): unknown => {
    if (typeof object === 'object') {
        if (isMap(object)) {
            const newObject: Mapping<unknown> = {}
            for (let [key, value] of object) {
                if (deep)
                    value = convertMapToPlainObject(value, deep)

                if (['number', 'string'].includes(typeof key))
                    newObject[String(key)] = value
            }

            return newObject
        }

        if (deep)
            if (isPlainObject(object))
                for (const [key, value] of Object.entries(object))
                    (object as Mapping<unknown>)[key] =
                        convertMapToPlainObject(value, deep)
            else if (Array.isArray(object)) {
                let index = 0

                for (const value of object as Array<unknown>) {
                    (object as Array<unknown>)[index] =
                        convertMapToPlainObject(value, deep)

                    index += 1
                }
            } else if (isSet(object)) {
                const cache: Array<unknown> = []

                for (const value of object) {
                    object.delete(value)

                    cache.push(convertMapToPlainObject(value, deep))
                }

                for (const value of cache)
                    object.add(value)
            }
    }

    return object
}
/**
 * Converts given plain object and all nested found objects to
 * corresponding map.
 * @param object - Object to convert to.
 * @param deep - Indicates whether to perform a recursive conversion.
 * @returns Given object as map.
 */
export const convertPlainObjectToMap = (
    object: unknown, deep = true
): unknown => {
    if (typeof object === 'object') {
        if (isPlainObject(object)) {
            const newObject = new Map<number | string, unknown>()
            for (const [key, value] of Object.entries(object)) {
                if (deep)
                    (object as Mapping<unknown>)[key] =
                        convertPlainObjectToMap(value, deep)

                newObject.set(key, (object as Mapping<unknown>)[key])
            }

            return newObject
        }

        if (deep)
            if (Array.isArray(object)) {
                let index = 0
                for (const value of object as Array<unknown>) {
                    (object as Array<unknown>)[index] =
                        convertPlainObjectToMap(value, deep)

                    index += 1
                }
            } else if (isMap(object))
                for (const [key, value] of object)
                    object.set(key, convertPlainObjectToMap(value, deep))
            else if (isSet(object)) {
                const cache: Array<unknown> = []

                for (const value of object) {
                    object.delete(value)
                    cache.push(convertPlainObjectToMap(value, deep))
                }

                for (const value of cache)
                    object.add(value)
            }
    }

    return object
}
/**
 * Replaces given pattern in each value in given object recursively with
 * given string replacement.
 * @param object - Object to convert substrings in.
 * @param pattern - Regular expression to replace.
 * @param replacement - String to use as replacement for found patterns.
 * @returns Converted object with replaced patterns.
 */
export const convertSubstringInPlainObject = <
    Type extends Mapping<unknown> = PlainObject
>(object: Type, pattern: RegExp | string, replacement: string): Type => {
    for (const [key, value] of Object.entries(object))
        if (isPlainObject(value))
            object[key as keyof Type] =
                convertSubstringInPlainObject(value, pattern, replacement) as
                    unknown as ValueOf<Type>
        else if (typeof value === 'string')
            (object as unknown as Mapping)[key] =
                value.replace(pattern, replacement)

    return object
}
/**
 * Removes given key from given object recursively.
 * @param object - Object to process.
 * @param keys - List of keys to remove.
 * @returns Processed given object.
 */
export const removeKeyPrefixes = <T>(
    object: T, keys: Array<string> | string = '#'
): T => {
    const resolvedKeys: Array<string> = ([] as Array<string>).concat(keys)

    if (Array.isArray(object)) {
        let index = 0
        for (const subObject of object.slice()) {
            let skip = false
            if (typeof subObject === 'string') {
                for (const key of resolvedKeys)
                    if (subObject.startsWith(`${key}:`)) {
                        (object as Array<string>).splice(index, 1)

                        skip = true
                        break
                    }

                if (skip)
                    continue
            }

            (object as Array<unknown>)[index] =
                removeKeyPrefixes(subObject, resolvedKeys)

            index += 1
        }
    } else if (isSet(object))
        for (const subObject of new Set(object)) {
            let skip = false

            if (typeof subObject === 'string') {
                for (const key of resolvedKeys)
                    if (subObject.startsWith(`${key}:`)) {
                        object.delete(subObject)
                        skip = true
                        break
                    }

                if (skip)
                    continue
            }

            removeKeyPrefixes(subObject, resolvedKeys)
        }
    else if (isMap(object))
        for (const [key, subObject] of new Map(object)) {
            let skip = false

            if (typeof key === 'string') {
                for (const resolvedKey of resolvedKeys) {
                    const escapedKey = escapeRegularExpressions(resolvedKey)
                    if (new RegExp(`^${escapedKey}[0-9]*$`).test(key)) {
                        object.delete(key)
                        skip = true
                        break
                    }
                }

                if (skip)
                    continue
            }

            object.set(key, removeKeyPrefixes(subObject, resolvedKeys))
        }
    else if (isObject(object))
        for (const [key, value] of Object.entries(Object.assign(
            {}, object
        ))) {
            let skip = false

            for (const resolvedKey of resolvedKeys) {
                const escapedKey: string = escapeRegularExpressions(resolvedKey)

                if (new RegExp(`^${escapedKey}[0-9]*$`).test(key)) {
                    delete (object as unknown as Mapping<unknown>)[key]
                    skip = true
                    break
                }
            }

            if (skip)
                continue

            ;(object as unknown as Mapping<unknown>)[key] =
                removeKeyPrefixes(value, resolvedKeys)
        }

    return object
}
