// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module stringParts/compilation */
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
    CompilationResult,
    CompileExpressionOptions,
    EvaluateExpressionOptions,
    EvaluationResult,
    Mapping,
    PlainObject,
    TemplateFunction,
    ValueOf
} from '../type'

import {DEFAULT_ENCODING} from '../constants'
import {globalContext} from '../context'
import {isFileSync, imports} from '../filesystem'
import {represent} from '../object'
// endregion
export const KNOWN_DISALLOWED_VARIABLE_NAMES_BUT_OBJECT_KEYS = [
    'default',
    'if', 'for',
    'class', 'function', 'return',
    'const', 'let', 'var'
]
export const POLYFILL_TEMPLATE_STRINGS = {value: false}
// Partial regular expression matching symbols which should be allowed within a
// variable name excluding the first character.
export const ALLOWED_VARIABLE_SYMBOLS = '0-9a-zA-Z_$'
// Partial regular expression matching symbols which should be allowed as
// starting character for a variable name.
export const ALLOWED_STARTING_VARIABLE_SYMBOLS = 'a-zA-Z_$'
export const AsyncFunction=
    /*
        eslint-disable
        @typescript-eslint/no-implied-eval,@typescript-eslint/no-unsafe-call
    */
    new Function('return Object.getPrototypeOf(async function() {})')()
        .constructor
    /*
        eslint-enable
        @typescript-eslint/no-implied-eval,@typescript-eslint/no-unsafe-call
    */
/**
 * Compiles a given string as an expression with given scope names.
 * @param expression - The string to interpret.
 * @param givenOptions - Expression options.
 * @param givenOptions.scope - Scope to extract names from.
 * @param givenOptions.execute - Indicates whether to execute or evaluate.
 * @param givenOptions.removeGlobalScope - Indicates whether to shadow global
 * scope.
 * @param givenOptions.binding - Object to apply as "this" in evaluation scope.
 * @param givenOptions.async - Indicates whether to compile an async function.
 * @returns Object of prepared scope name mappings and compiled function or
 * error string message if given expression couldn't be compiled.
 */
export const compile = <T = string, N extends Array<string> = Array<string>>(
    expression: string,
    givenOptions: Partial<CompileExpressionOptions<N>> = {}
): CompilationResult<T, N> => {
    const options: CompileExpressionOptions<N> = {
        scope: [] as unknown as N,
        async: false,
        execute: false,
        removeGlobalScope: true,
        binding: {},
        ...givenOptions
    }
    /*
        NOTE: We do this global variable name determining as close as possible
        to the compiling step to cover as much as possible global introduces
        variables.
    */
    const globalNames = Object.keys(globalThis)
        .concat('globalThis')
        .filter((name) =>
            new RegExp(
                `^[${ALLOWED_STARTING_VARIABLE_SYMBOLS}]` +
                `[${ALLOWED_VARIABLE_SYMBOLS}]*$`
            ).test(name) &&
            !KNOWN_DISALLOWED_VARIABLE_NAMES_BUT_OBJECT_KEYS
                .includes(name)
        )
    const result: CompilationResult<T, N> = {
        error: null,
        globalNames: globalNames,
        globalNamesUndefinedList: globalNames.map(() => undefined),
        originalScopeNames: (
            Array.isArray(options.scope) ?
                options.scope :
                typeof options.scope === 'string' ?
                    [options.scope] :
                    Object.keys(options.scope)
        ) as N,
        scopeNameMapping: {} as Record<N[number], string>,
        scopeNames: [],
        templateFunction: (): T => undefined as unknown as T
    }

    for (const name of result.originalScopeNames) {
        const newName: string = convertToValidVariableName(name)
        result.scopeNameMapping[name as N[number]] = newName
        result.scopeNames.push(newName)
    }
    // region try to polyfill template string literals for older engines
    if (POLYFILL_TEMPLATE_STRINGS.value)
        if (((
            globalContext as Mapping<unknown>
        ).Babel as Mapping<unknown> | undefined)?.transform)
            expression = (
                ((globalContext as Mapping<unknown>).Babel as Mapping<unknown>)
                    .transform as
                        ((value: string, options: Mapping<unknown>) =>
                            {code: string})
            )(
                `(${expression})`,
                {plugins: ['transform-template-literals']}
            ).code
        else if (
            expression.startsWith('`') && expression.endsWith('`')
        ) {
            const escapeMarker = '####'
            // Convert template string into legacy string concatenations.
            expression = expression
                // Mark simple escape sequences.
                .replace(/\\\$/g, escapeMarker)
                // Handle avoidable template expression: Use raw code.
                .replace(/^`\$\{([\s\S]+)}`$/, 'String($1)')
                // Use plain string with single quotes.
                .replace(/^`([^']+)`$/, `'$1'`)
                // Use plain string with double quotes.
                .replace(/^`([^"]+)`$/, '"$1"')
            // Use single quotes and hope (just a heuristic).
            const quote: string =
                expression.charAt(0) === '`' ? `'` : expression.charAt(0)
            expression = expression
                // Replace a simple placeholder.
                // NOTE: Replace complete bracket pairs.
                .replace(
                    /\$\{((([^{]*{[^}]*}[^}]*})|[^{}]+)+)}/g,
                    `${quote}+($1)+${quote}`
                )
                .replace(/^`([\s\S]+)`$/, `${quote}$1${quote}`)
                // Remove remaining newlines.
                .replace(/\n+/g, '')
                // Replace marked escape sequences.
                .replace(new RegExp(escapeMarker, 'g'), '\\$')
        }
    // endregion
    let innerTemplateFunction: TemplateFunction<T> | undefined

    try {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-call
        innerTemplateFunction = new (options.async ? AsyncFunction : Function)(
            ...(options.removeGlobalScope ? result.globalNames : []),
            ...result.scopeNames,
            `${options.execute ? '' : 'return '}${expression}`
        ) as TemplateFunction<T>
    } catch (error) {
        result.error =
            `Given ${options.async ? 'async' : 'sync'} expression ` +
            `"${expression}" could not be compiled width ` +
            `given scope names "${result.scopeNames.join('", "')}": ` +
            represent(error)
    }
    if (innerTemplateFunction) {
        const boundInnerTemplateFunction =
            innerTemplateFunction.bind(options.binding)
        result.templateFunction = options.removeGlobalScope ?
            (...parameters) =>
                /*
                    NOTE: We shadow existing global names to sandbox
                    expressions.
                */
                boundInnerTemplateFunction(
                    ...result.globalNamesUndefinedList, ...parameters
                ) :
            boundInnerTemplateFunction
    }

    return result
}
/**
 * Evaluates a given string as an expression against a given scope.
 * @param expression - The string to interpret.
 * @param givenOptions - Expression options.
 * @param givenOptions.scope - Scope to extract names from.
 * @param givenOptions.execute - Indicates whether to execute or evaluate.
 * @param givenOptions.removeGlobalScope - Indicates whether to shadow global
 * scope.
 * @param givenOptions.binding - Object to apply as "this" in evaluation scope.
 * @param givenOptions.async - Indicates whether to compile an async function.
 * @returns Object with an error message during parsing / running or result.
 */
export const evaluate = <T = string, S extends object = object>(
    expression: string,
    givenOptions: Partial<EvaluateExpressionOptions<S>> = {}
): EvaluationResult<T> => {
    const options: EvaluateExpressionOptions<S> = {
        scope: {} as S,
        async: false,
        execute: false,
        removeGlobalScope: true,
        binding: {},
        ...givenOptions
    }
    // NOTE: We extract string-only types from given scope type.
    type N = Array<keyof S extends string ? keyof S : never>

    const {
        error,
        originalScopeNames,
        scopeNames,
        templateFunction
    } = compile<T, N>(expression, options as CompileExpressionOptions<N>)

    let result: EvaluationResult<T> = {
        compileError: null,
        runtimeError: null,
        error: 'Not yet evaluated.',

        result: undefined
    }

    if (error) {
        result.compileError = result.error = error

        return result
    }

    try {
        result = {
            compileError: null,
            runtimeError: null,
            error: null,
            result: templateFunction(
                /*
                    NOTE: We want to be sure to have the same ordering as we
                    have for the scope names and to call internal registered
                    getter by retrieving values. So simple using
                    "...Object.values(scope)" is not appreciate here.
                */
                ...originalScopeNames.map((name: keyof S): ValueOf<S> =>
                    options.scope[name]
                )
            )
        }
    } catch (error) {
        result.error =
            result.runtimeError = (
                `Given ${options.async ? 'async' : 'sync'} expression ` +
                `"${expression}" could not be evaluated with given scope ` +
                `names "${scopeNames.join('", "')}": ` +
                represent(error)
            )
    }

    return result
}
/**
 * Evaluates a given string as an expression against a given scope. Does same
 * as "evaluate" but throws an exception if an error occurs and returns the
 * evaluated value instead of an object with error and result.
 * @param expression - The string to interpret.
 * @param options - Expression options.
 * @param options.scope - Scope to extract names from.
 * @param options.execute - Indicates whether to execute or evaluate.
 * @param options.removeGlobalScope - Indicates whether to shadow global scope.
 * @param options.binding - Object to apply as "this" in evaluation scope.
 * @param options.async - Indicates whether to compile an async function.
 * @returns Object with an error message during parsing / running or result.
 */
export const evaluateOrThrowError = <
    Result = string, Scope extends object = object
>(
        expression: string,
        options: Partial<EvaluateExpressionOptions<Scope>> = {}
    ): Result => {
    const evaluated: EvaluationResult<Result> = evaluate<Result, Scope>(
        expression, options
    )

    if (evaluated.error)
        throw new Error(evaluated.error)

    return evaluated.result as Result
}
/**
 * Translates a given name into a valid JavaScript one.
 * @param name - Name to convert.
 * @returns Converted name is returned.
 */
export const convertToValidVariableName = (name: string): string => {
    if (['class', 'default'].includes(name))
        return `_${name}`

    return name
        // Remove all disallowed starting characters.
        .replace(new RegExp(`^[^${ALLOWED_STARTING_VARIABLE_SYMBOLS}]+`), '')
        // Remove all disallowed characters within a variable name and make
        // continuing character upper case.
        .replace(
            new RegExp(`[^${ALLOWED_VARIABLE_SYMBOLS}]+([a-zA-Z])`, 'g'),
            (_fullMatch: string, firstLetter: string): string =>
                firstLetter.toUpperCase()
        )
}
/**
 * Converts a given serialized, base64 encoded or file path given object into a
 * native JavaScript one if possible.
 * @param serializedObject - Object as string.
 * @param scope - An optional scope which will be used to evaluate given object
 * in.
 * @param name - The name under given scope will be available.
 * @returns The parsed object if possible and null otherwise.
 */
export const parseEncodedObject = <T = PlainObject>(
    serializedObject: string, scope: Mapping<unknown> = {}, name = 'scope'
): null | T => {
    if (!imports.fs?.readFileSync)
        throw new Error('File system api could not be loaded.')

    if (serializedObject.endsWith('.json') && isFileSync(serializedObject))
        serializedObject =
            imports.fs.readFileSync(
                serializedObject, {encoding: DEFAULT_ENCODING}
            )

    serializedObject = serializedObject.trim()

    if (!serializedObject.startsWith('{'))
        serializedObject = (eval('Buffer') as typeof Buffer)
            .from(serializedObject, 'base64')
            .toString(DEFAULT_ENCODING)

    const result: EvaluationResult<T> =
        evaluate<T>(serializedObject, {scope: {[name]: scope}})

    if (typeof result.result === 'object')
        return result.result

    return null
}
