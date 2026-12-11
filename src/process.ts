// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module process */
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
import type {ChildProcess} from 'child_process'
import type {
    AnyFunction,
    ProcessCloseCallback,
    ProcessError,
    ProcessErrorCallback,
    ProcessHandler
} from './type'

import {NOOP} from './context'

/**
 * Determines the conventional shell return code of a process terminated by
 * given signal (128 plus the signal number).
 * @param signal - Signal name like "SIGKILL".
 * @returns Determined return code (1 if the signal number is unknown).
 */
export const determineSignalReturnCode = (signal: string): number => {
    // NOTE: Portable signal numbers (identical on all posix systems).
    const signalNumber: number | undefined = ({
        SIGHUP: 1,
        SIGINT: 2,
        SIGQUIT: 3,
        SIGILL: 4,
        SIGTRAP: 5,
        SIGABRT: 6,
        SIGFPE: 8,
        SIGKILL: 9,
        SIGSEGV: 11,
        SIGPIPE: 13,
        SIGALRM: 14,
        SIGTERM: 15
    } as Partial<Record<string, number>>)[signal]

    return signalNumber === undefined ? 1 : 128 + signalNumber
}
/**
 * Generates a one shot close handler which triggers given promise methods.
 * If a reason is provided it will be given as resolve target. An Error will be
 * generated if return code is not zero. The generated Error has a property
 * "returnCode" which provides corresponding process return code.
 * @param resolve - Promise's resolve function.
 * @param reject - Promise's reject function.
 * @param reason - Promise target if process has a zero return code.
 * @param callback - Optional function to call of process has successfully
 * finished.
 * @returns Process close handler function.
 */
export const getProcessCloseHandler = (
    resolve: ProcessCloseCallback,
    reject: ProcessErrorCallback,
    reason: unknown = null,
    callback: AnyFunction = NOOP
): ProcessHandler => {
    let finished = false

    return (returnCode: unknown, ...parameters: Array<unknown>): void => {
        if (finished)
            return

        finished = true

        /*
            NOTE: Processes terminated by a signal close with a "null" return
            code followed by the signal name.
        */
        const signal: null | string =
            returnCode === null && typeof parameters[0] === 'string' ?
                parameters[0] :
                null

        if (returnCode instanceof Error) {
            const error = returnCode as ProcessError
            if (typeof error.returnCode !== 'number')
                error.returnCode = 1
            error.parameters = parameters

            reject(error)
        } else if (signal) {
            const error = new Error(
                `Task was terminated by signal ${signal}`
            ) as ProcessError

            error.returnCode = determineSignalReturnCode(signal)
            error.parameters = parameters
            error.signal = signal

            reject(error)
        } else if (typeof returnCode !== 'number' || returnCode === 0) {
            callback()
            resolve({reason, parameters})
        } else {
            const error = new Error(
                `Task exited with error code ${String(returnCode)}`
            ) as ProcessError

            error.returnCode = returnCode
            error.parameters = parameters

            reject(error)
        }
    }
}
/**
 * Forwards given child process communication channels to corresponding current
 * process communication channels.
 * @param childProcess - Child process meta data.
 * @returns Given child process meta data.
 */
export const handleChildProcess = (
    childProcess: ChildProcess
): ChildProcess => {
    if (childProcess.stdout)
        childProcess.stdout.pipe(process.stdout)
    if (childProcess.stderr)
        childProcess.stderr.pipe(process.stderr)

    childProcess.on('close', (returnCode: number): void => {
        if (returnCode !== 0)
            console.error(`Task exited with error code ${String(returnCode)}`)
    })

    return childProcess
}
