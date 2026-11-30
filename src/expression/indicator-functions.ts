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
import type {
    BasicScopeType,

    AndExpression,
    OrExpression,
    ConcatExpression,
    MappingExpression,

    Expression,
    IfExpression,
    SwitchExpression,

    Operation,
    UnaryOperation,

    Condition,
    SelectorExpression,
    ArrayContainsExpression
} from './type'

import {isPlainObject} from '../indicators'

/**
 * Checks whether given expression is a plain object having given indicator key
 * and all given properties.
 * @param expression - Expression to check.
 * @param indicatorKey - Key identifying the expression type.
 * @param properties - Further properties the expression needs to have.
 * @returns A boolean indicating whether the expression matches.
 */
export const isSpecificExpression = (
    expression: Expression,
    indicatorKey: string,
    properties: Array<string> = []
) => {
    if (!(
        isPlainObject(expression) &&
        Object.prototype.hasOwnProperty.call(expression, indicatorKey)
    ))
        return false

    for (const name of properties)
        if (!Object.prototype.hasOwnProperty.call(expression, name))
            return false

    return true
}

/**
 * Checks whether given expression is a comparison condition.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isCondition = (expression: Expression): expression is Condition =>
    isSpecificExpression(expression, '$comparator', ['value1', 'value2'])


/**
 * Checks whether given expression is an "and" expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isAndExpression =
    (expression: Expression): expression is AndExpression =>
        isSpecificExpression(expression, '$and')

/**
 * Checks whether given expression is an "or" expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isOrExpression =
    (expression: Expression): expression is OrExpression =>
        isSpecificExpression(expression, '$or')

/**
 * Checks whether given expression is a concat expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isConcatExpression =
    (expression: Expression): expression is ConcatExpression =>
        isSpecificExpression(expression, '$concat')

/**
 * Checks whether given expression is a mapping expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isMappingExpression =
    (expression: Expression): expression is MappingExpression =>
        isSpecificExpression(expression, '$mapping', ['data'])


/**
 * Checks whether given expression is a binary operation.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isOperation = (expression: Expression): expression is Operation =>
    isSpecificExpression(expression, '$operator', ['operand1', 'operand2'])

/**
 * Checks whether given expression is a unary operation.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isUnaryOperation =
    (expression: Expression): expression is UnaryOperation =>
        isSpecificExpression(expression, '$operator', ['operand'])


/**
 * Checks whether given expression is an if expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isIfExpression =
    <Type>(expression: Expression<Type>): expression is IfExpression<Type> =>
        isSpecificExpression(expression, '$if')

/**
 * Checks whether given expression is a switch expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isSwitchExpression = <Type>(
    expression: Expression<Type>
): expression is SwitchExpression<Type> =>
        isSpecificExpression(expression, '$switch')


/**
 * Checks whether given expression is an array contains expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isArrayContainsExpression = <
    Type, ScopeType extends BasicScopeType
>(
        expression: Expression<Type, ScopeType>
    ): expression is ArrayContainsExpression =>
        isSpecificExpression(expression, '$arrayContains')

/**
 * Checks whether given expression is a selector expression.
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isSelector = <Type, ScopeType extends BasicScopeType>(
    expression: Expression<Type, ScopeType>
): expression is SelectorExpression<ScopeType> =>
        isSpecificExpression(expression, '$select')

/**
 * Checks whether given expression is a plain value (no known expression type).
 * @param expression - Expression to check.
 * @returns A boolean indicating the result.
 */
export const isValue = <Type, ScopeType extends BasicScopeType>(
    expression: Expression<Type, ScopeType>
): expression is Type =>
        !(
            isSelector<Type, ScopeType>(expression) ||
            isCondition(expression) ||
            isUnaryOperation(expression) ||
            isOperation(expression) ||
            isAndExpression(expression) ||
            isOrExpression(expression) ||
            isConcatExpression(expression) ||
            isMappingExpression(expression) ||
            isIfExpression(expression) ||
            isSwitchExpression(expression) ||
            isArrayContainsExpression(expression)
        )
