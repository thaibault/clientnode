// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module object */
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
import type {
    Mapping,
    NormalizedObjectMask,
    ObjectMaskConfiguration,
    RecursivePartial,
    ValueOf
} from './type'

import {IGNORE_NULL_AND_UNDEFINED_SYMBOL} from './constants'
import {isObject, isPlainObject, isMap} from './indicators'

export * from './objectParts/equals'

export * from './objectParts/copy'

export * from './objectParts/evaluation'

export * from './objectParts/proxy'

export * from './objectParts/represent'

export * from './objectParts/conversion'

/**
 * Extends given target object with given sources object. As target and
 * sources many expandable types are allowed but target and sources have to
 * come from the same type.
 * @param targetOrDeepIndicator - Maybe the target or deep indicator.
 * @param targetOrSource - Target or source object; depending on first
 * argument.
 * @param additionalSources - Source objects to extend into target.
 * @returns Returns given target extended with all given sources.
 */
export const extend = <T = Mapping<unknown>>(
    targetOrDeepIndicator: (
        boolean | typeof IGNORE_NULL_AND_UNDEFINED_SYMBOL | RecursivePartial<T>
    ),
    targetOrSource?: null | RecursivePartial<T>,
    ...additionalSources: Array<RecursivePartial<T>>
): T => {
    let deep: boolean | typeof IGNORE_NULL_AND_UNDEFINED_SYMBOL = false
    let sources: Array<RecursivePartial<T> | null> = additionalSources
    let target: null | RecursivePartial<T> | undefined

    if (
        targetOrDeepIndicator === IGNORE_NULL_AND_UNDEFINED_SYMBOL ||
        typeof targetOrDeepIndicator === 'boolean'
    ) {
        // Handle a deep copy situation and skip deep indicator and target.
        deep = targetOrDeepIndicator as
            boolean | typeof IGNORE_NULL_AND_UNDEFINED_SYMBOL
        target = targetOrSource
    } else {
        target = targetOrDeepIndicator
        if (isObject(targetOrSource))
            sources = [targetOrSource, ...sources]
        else if (targetOrSource !== undefined)
            target = targetOrSource
    }

    /**
     * Merges given value into given target value. Plain objects and maps are
     * extended recursively in deep mode, otherwise given value replaces the
     * target value.
     * @param targetValue - Existing value of the target.
     * @param value - Value to merge in.
     * @returns The merged value.
     */
    const mergeValue = (
        targetValue: ValueOf<T>, value: ValueOf<T>
    ): ValueOf<T> => {
        if (value === targetValue)
            return targetValue

        // Traverse recursively if we're merging plain objects or maps.
        if (deep && value && (isPlainObject(value) || isMap(value))) {
            let clone: ValueOf<T>
            if (isMap(value))
                clone = (targetValue && isMap(targetValue)) ?
                    targetValue :
                    new Map() as unknown as ValueOf<T>
            else
                clone = (targetValue && isPlainObject(targetValue)) ?
                    targetValue :
                    {} as unknown as ValueOf<T>

            return extend(deep, clone as RecursivePartial<T>, value) as
                ValueOf<T>
        }

        return value
    }

    for (const source of sources) {
        let targetType: string = typeof target
        let sourceType: string = typeof source

        if (isMap(target))
            targetType += ' Map'
        if (isMap(source))
            sourceType += ' Map'

        if (targetType === sourceType && target !== source)
            if (isMap(target) && isMap(source))
                for (const [key, value] of source)
                    target.set(
                        key,
                        mergeValue(
                            target.get(key) as ValueOf<T>,
                            value as ValueOf<T>
                        )
                    )
            else if (
                isObject(target) && !Array.isArray(target) &&
                !(typeof Blob !== 'undefined' && target instanceof Blob) &&
                isObject(source) && !Array.isArray(source) &&
                !(typeof Blob !== 'undefined' && source instanceof Blob)
            ) {
                for (const [key, value] of Object.entries(source))
                    if (!(
                        deep === IGNORE_NULL_AND_UNDEFINED_SYMBOL &&
                        [null, undefined].includes(value as null)
                    ))
                        target[key as keyof T] = mergeValue(
                            target[key as keyof T] as ValueOf<T>,
                            value as ValueOf<T>
                        )
            } else
                target = source
        else
            target = source
    }

    return target as T
}
/**
 * Slices all properties from given object which does not match provided
 * object mask. Items can be explicitly whitelisted via "include" mask
 * configuration or black listed via "exclude" mask configuration.
 * @param object - Object to slice.
 * @param maskConfiguration - Mask configuration.
 * @returns Given but sliced object. If (nested) object will be modified a
 * flat copy of that object will be returned.
 */
export const mask = <Type extends Mapping<unknown> = Mapping<unknown>>(
    object: Type, maskConfiguration: ObjectMaskConfiguration
): RecursivePartial<Type> => {
    maskConfiguration = {exclude: false, include: true, ...maskConfiguration}

    if (
        maskConfiguration.exclude === true ||
        Array.isArray(maskConfiguration.exclude) &&
        maskConfiguration.exclude.length === 0 ||
        maskConfiguration.include === false ||
        typeof object !== 'object'
    )
        return {}

    const exclude: NormalizedObjectMask =
        Array.isArray(maskConfiguration.exclude) ?
            maskConfiguration.exclude.reduce(
                (mask, key) => ({...mask, [key]: true}),
                {}
            ) :
            maskConfiguration.exclude as NormalizedObjectMask
    const include: NormalizedObjectMask =
        Array.isArray(maskConfiguration.include) ?
            maskConfiguration.include.reduce(
                (mask, key) => ({...mask, [key]: true}),
                {}
            ) :
            maskConfiguration.include as NormalizedObjectMask

    let result: Partial<Type> = {}
    if (isPlainObject(include)) {
        for (const [key, value] of Object.entries(include))
            if (Object.prototype.hasOwnProperty.call(object, key))
                if (value === true)
                    result[key as keyof Type] = object[key as keyof Type]
                else if (
                    (
                        isPlainObject(value) ||
                        Array.isArray(value) && value.length
                    ) &&
                    typeof object[key as keyof Type] === 'object'
                )
                    (result as Mapping<Mapping<unknown>>)[key] = mask(
                        (object as Mapping<Mapping<unknown>>)[key],
                        {include: value}
                    )
    } else
        // In this branch "mask.include === true" holds.
        result = object

    if (isPlainObject(exclude)) {
        let useCopy = false
        const copy: RecursivePartial<Type> = {...result}

        for (const [key, value] of Object.entries(exclude))
            if (Object.prototype.hasOwnProperty.call(copy, key))
                if (value === true) {
                    useCopy = true

                    delete copy[key as keyof Type]
                } else if (
                    (
                        isPlainObject(value) ||
                        Array.isArray(value) && value.length
                    ) &&
                    typeof copy[key as keyof Type] === 'object'
                ) {
                    const current: ValueOf<Type> =
                        copy[key as keyof Type] as ValueOf<Type>

                    ;(copy as Mapping<Mapping<unknown>>)[key] = mask(
                        (copy as Mapping<Mapping<unknown>>)[key],
                        {exclude: value}
                    )

                    if (
                        copy[key as keyof Type] as ValueOf<Type> !==
                        current
                    )
                        useCopy = true
                }

        if (useCopy)
            result = copy
    }

    return result
}
/**
 * Modifies given target corresponding to given source and removes source
 * modification infos.
 * @param target - Object to modify.
 * @param source - Source object to load modifications from.
 * @param removeIndicatorKey - Indicator property name or value to mark a
 * value to remove from object or list.
 * @param prependIndicatorKey - Indicator property name to mark a value to
 * prepend to target list.
 * @param appendIndicatorKey - Indicator property name to mark a value to
 * append to target list.
 * @param positionPrefix - Indicates a prefix to use a value on given
 * position to add or remove.
 * @param positionSuffix - Indicates a suffix to use a value on given
 * position to add or remove.
 * @param parentSource - Source context to remove modification info from
 * (usually only needed internally).
 * @param parentKey - Source key in given source context to remove
 * modification info from (usually only needed internally).
 * @returns Given target modified with given source.
 */
export const modifyObject = <T = unknown>(
    target: T,
    source: unknown,
    removeIndicatorKey = '__remove__',
    prependIndicatorKey = '__prepend__',
    appendIndicatorKey = '__append__',
    positionPrefix = '__',
    positionSuffix = '__',
    parentSource: unknown = null,
    parentKey: unknown = null
): T => {
    if (isMap(source) && isMap(target)) {
        for (const [key, value] of source)
            if (target.has(key))
                modifyObject(
                    target.get(key) as ValueOf<T>,
                    value as Map<unknown, unknown> | Mapping<unknown> | null,
                    removeIndicatorKey,
                    prependIndicatorKey,
                    appendIndicatorKey,
                    positionPrefix,
                    positionSuffix,
                    source,
                    key
                )
    } else if (isObject(source) && isObject(target))
        for (const [key, sourceValue] of Object.entries(source)) {
            let index = NaN
            if (
                Array.isArray(target) &&
                key.startsWith(positionPrefix) &&
                key.endsWith(positionSuffix)
            ) {
                index = parseInt(
                    key.substring(
                        positionPrefix.length,
                        key.length -
                        positionSuffix.length
                    ),
                    10
                )
                if (index < 0 || index >= target.length)
                    index = NaN
            }

            if (
                [removeIndicatorKey, prependIndicatorKey, appendIndicatorKey]
                    .includes(key) ||
                !isNaN(index)
            ) {
                if (Array.isArray(target))
                    if (key === removeIndicatorKey) {
                        const values: Array<unknown> =
                            ([] as Array<unknown>).concat(sourceValue)
                        for (const value of values)
                            if (
                                typeof value === 'string' &&
                                value.startsWith(positionPrefix) &&
                                value.endsWith(positionSuffix)
                            )
                                target.splice(
                                    parseInt(
                                        value.substring(
                                            positionPrefix.length,
                                            value.length -
                                            positionSuffix.length
                                        ),
                                        10
                                    ),
                                    1
                                )
                            else if (target.includes(value))
                                target.splice(target.indexOf(value), 1)
                            else if (
                                typeof value === 'number' &&
                                value < target.length
                            )
                                target.splice(value, 1)
                    } else if (key === appendIndicatorKey)
                        target = target.concat(sourceValue) as unknown as T
                    else if (key === prependIndicatorKey)
                        target = ([] as Array<unknown>)
                            .concat(sourceValue)
                            .concat(target) as unknown as T
                    else if (isObject(target[index]) && isObject(sourceValue))
                        extend(
                            true,
                            modifyObject(
                                target[index] as RecursivePartial<ValueOf<T>>,
                                sourceValue as RecursivePartial<ValueOf<T>>,
                                removeIndicatorKey,
                                prependIndicatorKey,
                                appendIndicatorKey,
                                positionPrefix,
                                positionSuffix
                            ),
                            target[index] as RecursivePartial<ValueOf<T>>,
                            sourceValue as RecursivePartial<ValueOf<T>>
                        )
                    else
                        target[index] = sourceValue as ValueOf<T>
                else if (key === removeIndicatorKey)
                    for (const value of ([] as Array<unknown>).concat(
                        sourceValue
                    ))
                        if (
                            typeof value === 'string' &&
                            Object.prototype.hasOwnProperty.call(
                                target, value
                            )
                        )
                            delete (
                                target as unknown as Mapping<unknown>
                            )[value]
                delete source[key]

                if (parentSource && typeof parentKey === 'string')
                    delete (
                        parentSource as Mapping<unknown>
                    )[parentKey]
            } else if (
                target !== null &&
                Object.prototype.hasOwnProperty.call(target, key)
            )
                (target as unknown as Mapping<unknown>)[key] =
                    modifyObject(
                        (target as unknown as Mapping<ValueOf<T>>)[key],
                        sourceValue,
                        removeIndicatorKey,
                        prependIndicatorKey,
                        appendIndicatorKey,
                        positionPrefix,
                        positionSuffix,
                        source,
                        key
                    )
        }

    return target
}
