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
import {expect, test} from '@jest/globals'

import {globalContext} from '../../context'
import {
    addSeparatorToPath,
    encodeURIComponentExtended,
    getDomainName,
    getPortNumber,
    getProtocolName,
    getURLParameter,
    hasPathPrefix,
    normalizeURL,
    representURL,
    serviceURLEquals
} from '../../string'
import {testEach, testEachAgainstSameExpectation} from '../../test-helper'

testEach(
    'addSeparatorToPath',
    addSeparatorToPath,

    ['', ''],
    ['/', '/'],
    ['/a/', '/a'],
    ['/a/bb/', '/a/bb/'],
    ['/a/bb/', '/a/bb'],
    ['/a/bb|', '/a/bb', '|'],
    ['/a/bb/|', '/a/bb/', '|']
)
//// region url handling
testEach(
    'encodeURIComponentExtended',
    encodeURIComponentExtended,

    ['', ''],
    ['+', ' '],
    ['%20', ' ', true],
    ['@:$,+', '@:$, '],
    ['%2B', '+']
)
testEach(
    'getDomainName',
    getDomainName,

    ['www.test.de', 'https://www.test.de/site/subSite?param=value#hash'],
    ['', 'a', ''],
    ['www.test.de', 'http://www.test.de'],
    ['a.de', 'http://a.de'],
    ['localhost', 'http://localhost'],
    ['a', 'localhost', 'a'],
    /*
        NOTE: "globalContext.location?.hostname" does not work since
        experiencing a compiler bug.
    */
    [
        globalContext.location && globalContext.location.hostname || '',
        'a',
        globalContext.location && globalContext.location.hostname
    ],
    ['a', '//a'],
    [
        globalContext.location && globalContext.location.hostname || '',
        'a/site/subSite?param=value#hash',
        globalContext.location && globalContext.location.hostname
    ],
    [
        globalContext.location && globalContext.location.hostname || '',
        '/a/site/subSite?param=value#hash',
        globalContext.location && globalContext.location.hostname
    ],
    [
        'alternate.local',
        '//alternate.local/a/site/subSite?param=value#hash'
    ],
    ['alternate.local', '//alternate.local/']
)
testEach(
    'getPortNumber',
    getPortNumber,

    [443, 'https://www.test.de/site/subSite?param=value#hash'],
    [80, 'http://www.test.de'],
    [0, 'http://www.test.de', 0],
    [0, 'www.test.de', 0],
    [0, 'a', 0],
    [0, 'a', 0],
    [80, 'a:80'],
    [20, 'a:20'],
    [444, 'a:444'],
    [89, 'http://localhost:89'],
    [89, 'https://localhost:89']
)
testEach(
    'getProtocolName',
    getProtocolName,

    ['https', 'https://www.test.de/site/subSite?param=value#hash'],
    ['http', 'http://www.test.de'],
    /*
        NOTE: "globalContext.location?.hostname" does not work since
        experiencing a compiler bug.
    */
    [
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        ) ||
        '',
        '//www.test.de',
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        )
    ],
    ['http', 'http://a.de'],
    ['ftp', 'ftp://localhost'],
    [
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        ) ||
        '',
        'a',
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        )

    ],
    [
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        ) ||
        '',
        'a/site/subSite?param=value#hash',
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        )

    ],
    ['a', '/a/site/subSite?param=value#hash', 'a'],
    ['b', 'alternate.local/a/site/subSite?param=value#hash', 'b'],
    ['c', 'alternate.local/', 'c'],
    [
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        ) ||
        '',
        '',
        globalContext.location &&
        (globalContext.location.protocol).substring(
            0, globalContext.location.protocol.length - 1
        )
    ]
)
test.each([
    [null], [null, true, '&'], [null, false, '&'], [null, false, '#']
])(
    'Array.isArray(getURLParameter(...%p)) === true',
    (...parameters: Parameters<typeof getURLParameter>) => {
        expect(Array.isArray(getURLParameter(...parameters)))
            .toStrictEqual(true)
    }
)
testEach(
    'getURLParameter',
    getURLParameter,

    [null, 'notExisting'],
    [null, 'notExisting', true],
    [null, 'notExisting', false, '&'],
    [null, 'notExisting', false, '#'],
    [null, 'notExisting', true, '#'],
    ['2', 'test', false, '?test=2'],
    ['2', 'test', false, 'test=2'],
    ['2', 'test', false, 'test=2&a=2'],
    ['2', 'test', false, 'b=3&test=2&a=2'],
    ['2', 'test', false, '?b=3&test=2&a=2'],
    ['2', 'test', false, '?b=3&test=2&a=2'],
    [['2'], 'test', true, '?b=3&test=2&a=2'],
    [['1', '2'], 'test', true, '?test=1&b=3&test=2&a=2'],
    ['2', 'test', false, '&', '$', '!', '', '#$test=2'],
    ['4', 'test', false, '&', '$', '!', '?test=4', '#$test=3'],
    [null, 'a', false, '&', '$', '!', '?test=4', '#$test=3'],
    ['3', 'test', false, '#', '$', '!', '?test=4', '#$test=3'],
    ['4', 'test', false, '#', '$', '!', '', '#!test#$test=4'],
    ['4', 'test', false, '#', '$', '!', '', '#!/test/a#$test=4'],
    ['4', 'test', false, '#', '$', '!', '', '#!/test/a/#$test=4'],
    ['4', 'test', false, '#', '$', '!', '', '#!test/a/#$test=4'],
    ['4', 'test', false, '#', '$', '!', '', '#!/#$test=4'],
    ['4', 'test', false, '#', '$', '!', '', '#!test?test=3#$test=4'],
    ['3', 'test', false, '&', '?', '!', null, '#!a?test=3'],
    ['4', 'test', false, '&', '$', '!', null, '#!test#$test=4'],
    ['4', 'test', false, '&', '$', '!', null, '#!test?test=3#$test=4'],
    [['4'], 'test', true, '&', '$', '!', null, '#!test?test=3#$test=4'],
    [
        ['2', '4'],
        'test',
        true,
        '&',
        '$',
        '!',
        null,
        '#!test?test=3#$test=2&test=4'
    ]
)
testEachAgainstSameExpectation(
    'hasPathPrefix',
    hasPathPrefix,
    true,

    ['/admin', '/admin'],
    ['test', 'test'],
    ['', ''],
    ['a', 'a/b'],
    ['a/', 'a/b'],
    ['/admin', '/admin#test', '#']
)
testEachAgainstSameExpectation(
    'hasPathPrefix',
    hasPathPrefix,
    false,

    ['b', 'a/b'],
    ['b/', 'a/b'],
    ['/admin/', '/admin/test', '#'],
    ['/admin', '/admin/test', '#']
)
testEach(
    'normalizeURL',
    normalizeURL,

    ['http://www.test.com', 'www.test.com'],
    ['http://test', 'test'],
    ['http://test', 'http://test'],
    ['https://test', 'https://test']
)
testEach(
    'representURL',
    representURL,

    ['www.test.com', 'http://www.test.com'],
    ['ftp://www.test.com', 'ftp://www.test.com'],
    ['www.test.com', 'https://www.test.com'],
    ['', undefined],
    ['', null],
    ['', false],
    ['', true],
    ['', ''],
    ['', ' ']
)
testEachAgainstSameExpectation(
    'serviceURLEquals',
    serviceURLEquals,
    true,

    [
        'https://www.test.de/site/subSite?param=value#hash',
        'https://www.test.de/site/subSite?param=value#hash'
    ],
    [
        '//www.test.de/site/subSite?param=value#hash',
        '//www.test.de/site/subSite?param=value#hash'
    ],
    /*
        NOTE: "globalContext.location?.hostname" does not work since
        experiencing a compiler bug.
    */
    [
        `${
            globalContext.location ?
                globalContext.location.protocol :
                'http:'
        }//www.test.de/` +
        'site/subSite?param=value#hash',
        `${
            globalContext.location ?
                globalContext.location.protocol :
                'http:'
        }//www.test.de/` +
        'site/subSite?param=value#hash'
    ],
    [
        'https://www.test.de:443/site/subSite?param=value#hash',
        'https://www.test.de/site/subSite?param=value#hash'
    ],
    [
        '//www.test.de:80/site/subSite?param=value#hash',
        '//www.test.de/site/subSite?param=value#hash'
    ],
    [
        globalContext.location && globalContext.location.href ||
        'http://localhost',
        globalContext.location && globalContext.location.href ||
        'http://localhost'
    ],
    [
        '1',
        globalContext.location && globalContext.location.href ||
        'http://localhost'
    ],
    [
        '#1',
        globalContext.location && globalContext.location.href ||
        'http://localhost'
    ],
    [
        '/a',
        globalContext.location && globalContext.location.href ||
        'http://localhost'
    ]
)
testEachAgainstSameExpectation(
    'serviceURLEquals',
    serviceURLEquals,
    false,

    /*
        NOTE: "globalContext.location?.hostname" does not work since
        experiencing a compiler bug.
    */
    [
        `${
            globalContext.location ?
                globalContext.location.protocol :
                'http:'
        }//www.test.de/` +
        'site/subSite?param=value#hash',
        'ftp://www.test.de/site/subSite?param=value#hash'
    ],
    [
        'https://www.test.de/site/subSite?param=value#hash',
        'http://www.test.de/site/subSite?param=value#hash'
    ],
    [
        'http://www.test.de/site/subSite?param=value#hash',
        'test.de/site/subSite?param=value#hash'
    ],
    [
        `${
            globalContext.location ?
                globalContext.location.protocol :
                'http:'
        }//www.test.de:` +
        String(globalContext.location && globalContext.location.port || 8) +
        '/site/subSite?param=value#hash/site/subSite?param=value#hash',
        globalContext.location && globalContext.location.href ||
        'http://localhost:8080'
    ],
    [
        'http://www.test.de:' +
        String(globalContext.location && globalContext.location.port || 80) +
        '/site/subSite?param=value#hash',
        'https://www.test.de/site/subSite?param=value#hash'
    ]
)
//// endregion
