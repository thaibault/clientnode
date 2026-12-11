// #!/usr/bin/env babel-node
// -*- coding: utf-8 -*-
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
import {afterEach, beforeEach, describe, expect, test} from '@jest/globals'

import {globalContext} from '../context'
import {checkReachability, checkUnreachability} from '../data-transfer'
import {
    TEST_DEFINED_SYMBOL,
    testEachResolvedPromiseAgainstSameExpectation,
    testEachRejectedPromiseAgainstSameExpectation
} from '../test-helper'
import {timeout} from '../utility'

const REACHABLE_URL = 'http://reachable'
/**
 * Answers requests without any network access: Only "REACHABLE_URL" responds
 * (with status code 200). All other requests fail like unknown hosts do.
 * NOTE: Real requests depend on the current machine (like a local web server
 * answering "localhost" or slow name resolution behind a proxy) and could
 * exceed the test timeout.
 * @param input - Requested resource.
 * @param init - Request options.
 * @returns A promise resolving to a minimal response.
 */
const fetchStub = (
    input: RequestInfo | URL, init?: RequestInit
): Promise<Response> => {
    if (init?.signal?.aborted)
        return Promise.reject(new Error('Request aborted.'))

    const url: string = typeof input === 'string' ?
        input :
        input instanceof URL ? input.href : input.url
    if (url === REACHABLE_URL)
        return Promise.resolve({status: 200} as Response)

    return Promise.reject(new TypeError('fetch failed'))
}

describe('data-transfer', (): void => {
    let originalFetch: typeof globalContext.fetch
    beforeEach((): void => {
        originalFetch = globalContext.fetch
        globalContext.fetch = fetchStub
    })
    afterEach((): void => {
        globalContext.fetch = originalFetch
    })

    testEachRejectedPromiseAgainstSameExpectation(
        'checkReachability',
        checkReachability,
        TEST_DEFINED_SYMBOL,

        ['unknownURL'],
        ['unknownURL', {statusCodes: 301}],
        [REACHABLE_URL, {statusCodes: 301}],
        [
            'http://unknownHostName',
            {statusCodes: 200, timeoutInSeconds: .001, wait: true}
        ],
        [
            'http://unknownHostName',
            {statusCodes: [200], timeoutInSeconds: .001, wait: true}
        ],
        [
            'http://unknownHostName',
            {statusCodes: [200, 301], timeoutInSeconds: .001, wait: true}
        ]
    )
    test('checkReachability of a reachable url', async (): Promise<void> => {
        expect(await checkReachability(REACHABLE_URL))
            .toStrictEqual({status: 200})
        expect(await checkReachability(
            REACHABLE_URL, {statusCodes: [200, 301], wait: true}
        )).toStrictEqual({status: 200})
    })
    test(
        'checkReachability does not abort a successful response',
        async (): Promise<void> => {
            const abortController = new AbortController()
            await checkReachability(
                REACHABLE_URL, {abortController, wait: true}
            )
            await timeout()

            expect(abortController.signal.aborted).toStrictEqual(false)
        }
    )
    testEachResolvedPromiseAgainstSameExpectation(
        'checkUnreachability',
        checkUnreachability,
        TEST_DEFINED_SYMBOL,

        ['unknownURL', {statusCodes: 200}],
        ['unknownURL', {statusCodes: 200, timeoutInSeconds: 1, wait: true}],
        ['unknownURL', {statusCodes: [200], timeoutInSeconds: 1, wait: true}],
        [
            'unknownURL',
            {statusCodes: [200, 301], timeoutInSeconds: 1, wait: true}
        ]
    )
    test('checkUnreachability of a reachable url', async (): Promise<void> => {
        await expect(checkUnreachability(REACHABLE_URL)).rejects.toThrow(
            `Given url "${REACHABLE_URL}" is reachable.`
        )
        await expect(checkUnreachability(REACHABLE_URL, {statusCodes: 200}))
            .rejects.toThrow(
                `Given url "${REACHABLE_URL}" is reachable and responses ` +
                'with status code "200".'
            )
        // NOTE: Other status codes indicate an unavailable resource.
        expect(await checkUnreachability(REACHABLE_URL, {statusCodes: 301}))
            .toStrictEqual(new Error('Given status code is not "301".'))

        for (const statusCodes of [[], 200, [200, 301]])
            await expect(checkUnreachability(
                REACHABLE_URL,
                {
                    pollIntervalInSeconds: .001,
                    statusCodes,
                    timeoutInSeconds: .05,
                    wait: true
                }
            )).rejects.toThrow('Timeout of 0.05 seconds reached.')
    })
    test('checkUnreachability waits until unreachable', async (
    ): Promise<void> => {
        let numberOfRequests = 0
        globalContext.fetch = (): Promise<Response> => {
            numberOfRequests += 1

            return numberOfRequests < 3 ?
                Promise.resolve({status: 200} as Response) :
                Promise.reject(new TypeError('fetch failed'))
        }

        expect(await checkUnreachability(
            REACHABLE_URL,
            {
                pollIntervalInSeconds: .001,
                statusCodes: 200,
                timeoutInSeconds: 1,
                wait: true
            }
        )).toStrictEqual(new TypeError('fetch failed'))
        expect(numberOfRequests).toStrictEqual(3)
    })
    test('checkUnreachability with abort signal', async (
    ): Promise<void> => {
        const abortController = new AbortController()
        void timeout(0.25, () => {
            abortController.abort()
        })

        await expect(checkUnreachability(
            'http://unknownHostName',
            {
                options: {signal: abortController.signal},
                statusCodes: 200,
                timeoutInSeconds: 1,
                wait: true
            }
        )).resolves.toBeDefined()
    })
})
