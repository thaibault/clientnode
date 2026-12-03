// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
'use strict'
/* !
    region header
    Copyright Torben Sickert (info["~at~"]tsickert.com) 16.12.2012

    License
    -------

    This library written by Torben Sickert stands under a creative commons
    naming 4.0 international license.
    See https://creativecommons.org/licenses/by/4.0/deed.de
    endregion
*/
import type {TimeoutPromise} from '../type'

import {expect, jest, test} from '@jest/globals'

import {
    debounce, preventDefault, stopPropagation, timeout, trailingThrottle
} from '../utility'

/*
    NOTE: Fake timers make the timing assertions exact and independent from
    the current machine load (real waiting easily exceeds jest's default
    test timeout on busy machines).
*/
test('debounce', async (): Promise<void> => {
    jest.useFakeTimers()

    try {
        let testValue = false
        void debounce(() => {
            testValue = true
        })()
        expect(testValue).toStrictEqual(false)
        await jest.advanceTimersByTimeAsync(599)
        expect(testValue).toStrictEqual(false)
        await jest.advanceTimersByTimeAsync(1)
        expect(testValue).toStrictEqual(true)

        const callback = jest.fn()
        const debouncedCallback = debounce(callback, 1000, 'additional')
        void debouncedCallback('a')
        void debouncedCallback('b')
        void debouncedCallback('c')
        expect(callback).toHaveBeenCalledTimes(0)
        await jest.advanceTimersByTimeAsync(1000)
        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenLastCalledWith('c', 'additional')

        // NOTE: Each call restarts the threshold.
        void debouncedCallback('d')
        await jest.advanceTimersByTimeAsync(500)
        void debouncedCallback('e')
        await jest.advanceTimersByTimeAsync(999)
        expect(callback).toHaveBeenCalledTimes(1)
        await jest.advanceTimersByTimeAsync(1)
        expect(callback).toHaveBeenCalledTimes(2)
        expect(callback).toHaveBeenLastCalledWith('e', 'additional')

        const debouncedAsynchronousCallback =
            debounce(async (): Promise<boolean> => {
                await timeout()

                return true
            })
        const results = [
            debouncedAsynchronousCallback(),
            debouncedAsynchronousCallback(),
            debouncedAsynchronousCallback()
        ]
        await jest.advanceTimersByTimeAsync(600)
        // NOTE: Let the asynchronous callback's own timeout pass as well.
        await jest.runOnlyPendingTimersAsync()
        expect(await Promise.all(results)).toStrictEqual([true, true, true])
    } finally {
        jest.useRealTimers()
    }
})
test('trailingThrottle', async (): Promise<void> => {
    jest.useFakeTimers()

    try {
        let testValue = false
        trailingThrottle(() => {
            testValue = true
        })()
        expect(testValue).toStrictEqual(false)
        await jest.advanceTimersByTimeAsync(599)
        expect(testValue).toStrictEqual(false)
        await jest.advanceTimersByTimeAsync(1)
        expect(testValue).toStrictEqual(true)

        const callback = jest.fn()
        const throttledCallback =
            trailingThrottle(callback, 1000, 'additional')
        throttledCallback('a')
        throttledCallback('b')
        expect(callback).toHaveBeenCalledTimes(0)

        // NOTE: Further calls do not restart the threshold.
        await jest.advanceTimersByTimeAsync(500)
        throttledCallback('c')
        await jest.advanceTimersByTimeAsync(499)
        expect(callback).toHaveBeenCalledTimes(0)
        await jest.advanceTimersByTimeAsync(1)
        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenLastCalledWith('c', 'additional')

        throttledCallback('d')
        await jest.advanceTimersByTimeAsync(1000)
        expect(callback).toHaveBeenCalledTimes(2)
        expect(callback).toHaveBeenLastCalledWith('d', 'additional')
    } finally {
        jest.useRealTimers()
    }
})
test('preventDefault', () => {
    const mockCallback = jest.fn()
    const mockEvent = {preventDefault: mockCallback} as unknown as Event
    preventDefault(mockEvent)
    expect(mockCallback).toHaveBeenCalledTimes(1)
})
test('stopPropagation', () => {
    const mockCallback = jest.fn()
    const mockEvent = {stopPropagation: mockCallback} as unknown as Event
    stopPropagation(mockEvent)
    expect(mockCallback).toHaveBeenCalledTimes(1)
})
test('timeout', async (): Promise<void> => {
    expect(await timeout()).toStrictEqual(false)
    expect(await timeout(0)).toStrictEqual(false)
    expect(await timeout(1)).toStrictEqual(false)
    expect(timeout()).toBeInstanceOf(Promise)
    expect(timeout()).toHaveProperty('clear')

    const callback = jest.fn()

    const result: TimeoutPromise = timeout(10 ** 20, true)
    result.catch(callback)
    result.clear()
    await timeout()
    expect(callback).toHaveBeenCalledTimes(1)
    expect(callback).toHaveBeenLastCalledWith(true)

    expect(await timeout(callback)).toStrictEqual(false)
    expect(callback).toHaveBeenCalledTimes(2)
})
