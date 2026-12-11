// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
/** @module Lock */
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
import type {LockCallbackFunction, Mapping} from './type'

/**
 * Represents the lock state.
 * @property locks - Mapping of lock descriptions to their corresponding
 * callbacks.
 */
export class Lock<Type = string | undefined> {
    lock?: Array<LockCallbackFunction<Type>>
    locks: Mapping<Array<LockCallbackFunction<Type>>>
    /**
     * Initializes locks.
     * @param locks - Mapping of a lock description to callbacks for calling
     * when given lock should be released.
     */
    constructor(locks: Mapping<Array<LockCallbackFunction<Type>>> = {}) {
        this.locks = locks
    }
    /**
     * Calling this method introduces a starting point for a critical area with
     * potential race conditions. The area will be bind to given description
     * string. So don't use same names for different areas.
     * @param description - A short string describing the critical areas
     * properties.
     * @param callback - A procedure which should only be executed if the
     * interpreter isn't in the given critical area. The lock description
     * string will be given to the callback function.
     * @param autoRelease - Release the lock after execution of given callback.
     * @returns Returns a promise which will be resolved after releasing lock.
     */
    acquire(
        description?: string,
        callback?: LockCallbackFunction<Type>,
        autoRelease = false
    ): Promise<Type> {
        return new Promise<Type>((
            resolve: (value: Type) => void, reject: (reason: unknown) => void
        ): void => {
            /**
             * Runs given callback (if provided) and resolves the acquiring
             * promise with its (possibly asynchronous) result.
             * @param description - Lock description to forward to the
             * callback.
             * @returns The callback's result or a promise resolving to it.
             */
            const wrappedCallback: LockCallbackFunction<Type> = (
                description?: string
            ): Promise<Type> | Type => {
                /**
                 * Rejects the acquiring promise with given error and releases
                 * the lock if auto release is enabled.
                 * NOTE: Errors must not be thrown here since this callback
                 * may be called by the previous lock holder's release.
                 * @param error - Error the callback has thrown.
                 * @returns Nothing.
                 */
                const fail = (error: unknown): Type => {
                    if (autoRelease)
                        void this.release(description)

                    /*
                        eslint-disable
                        @typescript-eslint/prefer-promise-reject-errors
                    */
                    reject(error)
                    /*
                        eslint-enable
                        @typescript-eslint/prefer-promise-reject-errors
                    */

                    return undefined as Type
                }

                let result: Promise<Type> | Type | undefined
                if (callback)
                    try {
                        result = callback(description)
                    } catch (error) {
                        return fail(error)
                    }

                /**
                 * Releases the lock if auto release is enabled and resolves
                 * the acquiring promise with given value.
                 * @param value - Value to resolve with.
                 * @returns Given value.
                 */
                const finish = (value: Type): Type => {
                    if (autoRelease)
                        void this.release(description)

                    resolve(value)

                    return value
                }

                if ((result as null | Promise<Type>)?.then)
                    return (result as Promise<Type>).then(finish, fail)

                finish(result as Type)

                return result as Type
            }

            if (description) {
                if (Object.prototype.hasOwnProperty.call(
                    this.locks, description)
                )
                    this.locks[description].push(wrappedCallback)
                else {
                    this.locks[description] = []

                    void wrappedCallback(description)
                }

                return
            }

            if (this.lock)
                this.lock.push(wrappedCallback)
            else {
                this.lock = []

                void wrappedCallback(description)
            }
        })
    }
    /**
     * Calling this method causes the given critical area to be finished and
     * all functions given to "acquire()" will be executed in right order.
     * @param description - A short string describing the critical areas
     * properties.
     * @returns Returns the return (maybe promise resolved) value of the
     * callback given to the "acquire" method.
     */
    async release(description?: string): Promise<Type | undefined> {
        if (description) {
            if (Object.prototype.hasOwnProperty.call(
                this.locks, description
            )) {
                const callback: LockCallbackFunction<Type> | undefined =
                    this.locks[description].shift()

                if (callback === undefined)
                    delete this.locks[description]
                else
                    return await callback(description)
            }

            return
        }

        const callback: LockCallbackFunction<Type> | undefined =
            this.lock?.shift()

        if (callback === undefined)
            this.lock = undefined
        else
            return await callback()
    }
}

export default Lock
