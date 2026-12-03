// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module objectParts/proxy */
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
import type {
    AnyFunction,
    GetterFunction,
    Mapping,
    ProxyHandler,
    ProxyType,
    SetterFunction,
    ValueOf
} from '../type'

import {isFunction, isObject, isMap, isProxy, isSet} from '../indicators'
// endregion
/**
 * Adds dynamic getter and setter to any given data structure such as maps.
 * @param object - Object to proxy.
 * @param getterWrapper - Function to wrap each property get.
 * @param setterWrapper - Function to wrap each property set.
 * @param methodNames - Method names to perform actions on the given
 * object.
 * @param deep - Indicates to perform a deep wrapping of specified types.
 * @param typesToExtend - Types which should be extended (Checks are
 * performed via "value instanceof type".).
 * @returns Returns given object wrapped with a dynamic getter proxy.
 */
export const addDynamicGetterAndSetter = <T = unknown>(
    object: T,
    getterWrapper: GetterFunction | null = null,
    setterWrapper: null | SetterFunction = null,
    methodNames: Mapping = {},
    deep = true,
    typesToExtend: Array<unknown> = [Object]
): ProxyType<T> | T => {
    if (deep && typeof object === 'object')
        if (Array.isArray(object)) {
            let index = 0
            for (const value of object) {
                object[index] = addDynamicGetterAndSetter(
                    value, getterWrapper, setterWrapper, methodNames, deep
                )

                index += 1
            }
        } else if (isMap(object))
            for (const [key, value] of object)
                object.set(key, addDynamicGetterAndSetter(
                    value, getterWrapper, setterWrapper, methodNames, deep)
                )
        else if (isSet(object)) {
            const cache: Array<unknown> = []
            for (const value of object) {
                object.delete(value)
                cache.push(addDynamicGetterAndSetter(
                    value, getterWrapper, setterWrapper, methodNames, deep)
                )
            }

            for (const value of cache)
                object.add(value)
        } else if (object !== null)
            for (const [key, value] of Object.entries(object))
                (object as unknown as Mapping<unknown>)[key] =
                    addDynamicGetterAndSetter(
                        value as T[Extract<keyof T, string>],
                        getterWrapper,
                        setterWrapper,
                        methodNames,
                        deep
                    )

    if (getterWrapper || setterWrapper)
        for (const type of typesToExtend)
            if (
                isObject(object) && object instanceof (type as AnyFunction)
            ) {
                const defaultHandler: ProxyHandler<T> =
                    getProxyHandler<T>(object, methodNames)
                const handler: ProxyHandler<T> =
                    getProxyHandler<T>(object, methodNames)

                if (getterWrapper)
                    handler.get = (
                        _target: T, name: string | symbol
                    ): unknown => {
                        if (name === '__target__')
                            return object

                        if (name === '__revoke__')
                            return (): unknown => {
                                revoke()

                                return object
                            }

                        if (typeof object[name as keyof T] === 'function')
                            return object[name as keyof T]

                        return getterWrapper(
                            defaultHandler.get(proxy as T, name),
                            name,
                            object
                        )
                    }

                if (setterWrapper)
                    handler.set = (
                        _target: T, name: string | symbol, value: unknown
                    ): boolean =>
                        defaultHandler.set(
                            proxy as T,
                            name,
                            setterWrapper(name, value, object)
                        )
                const {proxy, revoke} =
                    Proxy.revocable({}, handler as ProxyHandler<object>)

                return proxy as ProxyType<T>
            }

    return object
}
/**
 * Generates a proxy handler which forwards all operations to given object
 * as there wouldn't be a proxy.
 * @param target - Object to proxy.
 * @param methodNames - Mapping of operand name to object specific method
 * name.
 * @returns Determined proxy handler.
 */
export const getProxyHandler = <T = unknown>(
    target: T, methodNames: Mapping = {}
): ProxyHandler<T> => {
    methodNames = {
        delete: '[]',
        get: '[]',
        has: '[]',
        set: '[]',
        ...methodNames
    }

    return {
        deleteProperty: (_targetObject: T, key: string | symbol): boolean => {
            if (methodNames.delete === '[]' && typeof key === 'string')
                delete target[key as keyof T]
            else
                return (
                    target[methodNames.delete as keyof T] as
                        unknown as
                        (key: string | symbol) => boolean
                )(key)

            return true
        },
        get: (_targetObject: T, key: string | symbol): unknown => {
            if (methodNames.get === '[]' && typeof key === 'string')
                return target[key as keyof T]

            return (
                target[methodNames.get as keyof T] as
                    unknown as
                    (key: string | symbol) => unknown
            )(key)
        },
        has: (_targetObject: T, key: string | symbol): boolean => {
            if (methodNames.has === '[]')
                return key in (target as object)

            return (
                target[methodNames.has as keyof T] as
                    unknown as
                    (key: string | symbol) => boolean
            )(key)
        },
        set: (
            _targetObject: T, key: string | symbol, value: unknown
        ): boolean => {
            if (methodNames.set === '[]' && typeof key === 'string')
                target[key as keyof T] = value as T[keyof T]
            else
                return (target[methodNames.set as keyof T] as
                        unknown as
                        (key: string | symbol, value: unknown) => boolean
                )(key, value)

            return true
        }
    }
}
/**
 * Removes a proxy from given data structure recursively.
 * @param object - Object to proxy.
 * @param seenObjects - Tracks all already processed objects to avoid
 * endless loops (usually only needed for internal purpose).
 * @returns Returns given object unwrapped from a dynamic proxy.
 */
export const unwrapProxy = <T = unknown>(
    object: ProxyType<T> | T, seenObjects: Set<unknown> = new Set<unknown>()
): T => {
    if (isObject(object)) {
        if (seenObjects.has(object))
            return object

        try {
            if (isFunction(object.__revoke__)) {
                /*
                    NOTE: Retrieve the revoke function before switching to the
                    proxied target since the target itself usually does not
                    provide one.
                */
                const revoke: () => void = object.__revoke__
                if (isProxy(object))
                    object = object.__target__

                revoke()
            }
        } catch {
            return object
        } finally {
            seenObjects.add(object)
        }

        if (Array.isArray(object)) {
            let index = 0
            for (const value of object) {
                object[index] = unwrapProxy(value, seenObjects)

                index += 1
            }
        } else if (isMap(object))
            for (const [key, value] of object)
                object.set(key, unwrapProxy(value, seenObjects))
        else if (isSet(object)) {
            const cache: Array<unknown> = []

            for (const value of object) {
                object.delete(value)
                cache.push(unwrapProxy(value, seenObjects))
            }

            for (const value of cache)
                object.add(value)
        } else
            for (const [key, value] of Object.entries(
                object as unknown as object
            ))
                object[key as keyof T] =
                    unwrapProxy(value, seenObjects) as ValueOf<T>
    }

    return object
}
