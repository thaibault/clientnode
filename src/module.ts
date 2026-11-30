// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module module */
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
import type {FirstParameter} from './type'

/**
 * Determines the global context of the current runtime environment.
 * @returns The global object ("globalThis", "window", "global" or "module" as
 * fallbacks).
 */
export const determineGlobalContext = (): Partial<typeof globalThis> => {
    if (typeof globalThis === 'undefined') {
        if (typeof window === 'undefined') {
            if (typeof global === 'undefined')
                return ((typeof module === 'undefined') ? {} : module) as
                    typeof globalThis

            if (Object.prototype.hasOwnProperty.call(global, 'window'))
                return global.window

            return global
        }

        return window
    }

    return globalThis
}
const globalContext = determineGlobalContext()

export let currentRequire =
    typeof globalContext.require === 'undefined' ?
        null :
        globalContext.require as null | typeof require
export let optionalRequire: <T = unknown>(id: string) => null | T
/**
 * Creates the exported "optionalRequire" function based on given require
 * function. It returns "null" instead of throwing if a module could not be
 * loaded.
 * @param localCurrentRequire - Require function to use.
 */
export const setOptionalRequire = (
    localCurrentRequire: typeof currentRequire
) => {
    optionalRequire = <T = unknown>(id: string): null | T => {
        try {
            return localCurrentRequire ? localCurrentRequire(id) as T : null
        } catch {
            return null
        }
    }
}
setOptionalRequire(currentRequire)

/**
 * Removes all entries from given require cache.
 * @param cache - Require cache to clear.
 * @returns A backup of all removed cache entries.
 */
export const clearRequireCache = (
    cache: typeof require.cache = currentRequire?.cache || require.cache
): typeof require.cache => {
    const backup: typeof require.cache = {}
    for (const [key, module] of Object.entries(cache)) {
        backup[key] = module
        delete cache[key]
    }

    return backup
}
// Make preprocessed require function available at runtime.
/**
 * Determines a require function at runtime, creating one via "node:module" if
 * none is available yet. The result is cached and used for "optionalRequire".
 * @returns A promise resolving to the require function or "null" if none could
 * be created.
 */
export const getCurrentRequire = async (): Promise<null | typeof require> => {
    if (currentRequire)
        return currentRequire

    try {
        const {createRequire} =
            await import(/* webpackIgnore: true */ 'node:module')
        currentRequire = createRequire(import.meta.url)
        setOptionalRequire(currentRequire)
        return currentRequire
    } catch (error) {
        console.error(error)

        return null
    }
}
/**
 * Checks whether the runtime supports the dynamic import syntax.
 * @returns A boolean indicating whether dynamic imports can be compiled.
 */
export const isImportSyntaxSupported = (): boolean => {
    try {
        // eslint-disable-next-line @typescript-eslint/no-implied-eval
        new Function('import("data:text/javascript,")')
        return true
    } catch {
        return false
    }
}
/**
 * Requires given module with an empty require cache so that it and all its
 * dependencies are freshly evaluated. The previous cache is restored
 * afterwards.
 * @param path - Module path to require.
 * @param requireFunction - Require function to use.
 * @returns The required module.
 */
export const isolatedRequire = (
    path: FirstParameter<typeof require>,
    requireFunction: typeof require = currentRequire || require
): ReturnType<typeof require> => {
    const backup = clearRequireCache(requireFunction.cache)

    try {
        return requireFunction(path as unknown as string) as
            ReturnType<typeof require>
        // eslint-disable-next-line no-useless-catch
    } catch (error) {
        throw error
    } finally {
        restoreRequireCache(requireFunction.cache, backup)
    }
}
/**
 * Dynamically imports given module without throwing.
 * @param id - Module specifier to import.
 * @param options - Import options to forward.
 * @returns A promise resolving to the imported module or "null" if dynamic
 * imports are not supported or the import failed.
 */
export const optionalImport = async <T = unknown>(
    id: string, options = {}
): Promise<null | T> => {
    try {
        /*
            NOTE: Avoid compiling the import expression at runtime (e.g. via
            "new Function"): Sandboxes like jest's vm modules bind such
            imports to the first context which compiled the surrounding
            module, so they fail in all subsequently created contexts.
            The magic comment avoids bundling given request.
        */
        return isImportSyntaxSupported() ?
            await (import(/* webpackIgnore: true */ id, options) as
                Promise<T>) :
            await Promise.resolve(null)
    } catch /* (error)*/ {
        // NOTE: Use for debugging only:
        // console.error('OptionalImport failed for', id, error)
        return await Promise.resolve(null)
    }
}
/**
 * Clears given require cache and writes given backup entries into it.
 * @param cache - Require cache to restore.
 * @param backup - Cache entries to restore.
 */
const restoreRequireCache = (
    cache: typeof require.cache = currentRequire?.cache || require.cache,
    backup: typeof require.cache
) => {
    clearRequireCache(cache)

    for (const [key, module] of Object.entries(backup))
        cache[key] = module
}
