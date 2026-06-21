
using Xunit;
using TimeExpression;

public class Tests
{
    // ========== Basic Unit Tests ==========
    [Fact] public void Units() => Assert.Equal(2, Evaluator.Evaluate("120m"));
    [Fact] public void Arithmetic() => Assert.Equal(7, Evaluator.Evaluate("1+2*3"));

    // ========== hh:mm Format Tests ==========
    [Fact] public void TimeFormat_OneHourThirtyMinutes() => Assert.Equal(1.5, Evaluator.Evaluate("1:30"));
    [Fact] public void TimeFormat_ZeroHourFifteenMinutes() => Assert.Equal(0.25, Evaluator.Evaluate("0:15"));
    [Fact] public void TimeFormat_TwoHourFortyFiveMinutes() => Assert.Equal(2.75, Evaluator.Evaluate("2:45"));
    [Fact] public void TimeFormat_TwelveHours() => Assert.Equal(12, Evaluator.Evaluate("12:00"));
    [Fact] public void TimeFormat_ThirtySeconds_AsMinutes() => Assert.Equal(0.5, Evaluator.Evaluate("0:30")); // 0 hours 30 minutes = 0.5 hours

    // ========== Mixed Format Tests ==========
    [Fact] public void MixedFormat_TimeAndMinutes() => Assert.Equal(2.5, Evaluator.Evaluate("1:30 + 60m"));
    [Fact] public void MixedFormat_TimeAndHours() => Assert.Equal(3.5, Evaluator.Evaluate("1:30 + 2h"));
    [Fact] public void MixedFormat_TimeAndDays() => Assert.Equal(25, Evaluator.Evaluate("1:00 + 1d"));
    [Fact] public void MixedFormat_DayMinusTime() => Assert.Equal(22.5, Evaluator.Evaluate("1d - 1:30"));

    // ========== Operator Precedence Tests ==========
    [Fact] public void Precedence_MultiplicationBeforeAddition() => Assert.Equal(7, Evaluator.Evaluate("1 + 2 * 3"));
    [Fact] public void Precedence_DivisionBeforeAddition() => Assert.Equal(4, Evaluator.Evaluate("2 + 6 / 3"));
    [Fact] public void Precedence_MultiplicationAndDivision() => Assert.Equal(4, Evaluator.Evaluate("8 / 2 * 1"));
    [Fact] public void Precedence_ComplexExpression() => Assert.Equal(11, Evaluator.Evaluate("1 + 2 * 3 + 4"));

    // ========== Parentheses Tests ==========
    [Fact] public void Parentheses_ChangePrecedence() => Assert.Equal(9, Evaluator.Evaluate("(1 + 2) * 3"));
    [Fact] public void Parentheses_NestedParentheses() => Assert.Equal(27, Evaluator.Evaluate("((1 + 2) * 3) * 3"));
    [Fact] public void Parentheses_TimeWithParentheses() => Assert.Equal(3.5, Evaluator.Evaluate("(1:30 + 2h) * 1")); // 1:30 = 1.5, + 2h = 3.5, * 1 = 3.5
    [Fact] public void Parentheses_ComplexTimeExpression() => Assert.Equal(3.25, Evaluator.Evaluate("(2:15 + 1h) / 1"));

    // ========== Unary Minus Tests ==========
    [Fact] public void UnaryMinus_SimpleNumber() => Assert.Equal(-5, Evaluator.Evaluate("-5"));
    [Fact] public void UnaryMinus_WithUnit() => Assert.Equal(-2, Evaluator.Evaluate("-120m"));
    [Fact] public void UnaryMinus_TimeFormat() => Assert.Equal(-1.5, Evaluator.Evaluate("-1:30"));
    [Fact] public void UnaryMinus_InExpression() => Assert.Equal(7, Evaluator.Evaluate("5 - -2")); // 5 - (-2) = 5 + 2 = 7
    [Fact] public void UnaryMinus_WithParentheses() => Assert.Equal(-7, Evaluator.Evaluate("-(1 + 2 * 3)")); // -(1 + 6) = -7

    // ========== Division Tests ==========
    [Fact] public void Division_SimpleIntegers() => Assert.Equal(2, Evaluator.Evaluate("6 / 3"));
    [Fact] public void Division_WithDecimals() => Assert.Equal(2.5, Evaluator.Evaluate("5 / 2"));
    [Fact] public void Division_TimeByNumber() => Assert.Equal(0.75, Evaluator.Evaluate("1:30 / 2"));
    [Fact] public void Division_HoursByMinutes() => Assert.Equal(2, Evaluator.Evaluate("2h / 60m"));

    // ========== Complex Expressions ==========
    [Fact] public void Complex_TimeArithmeticWithUnits() => Assert.Equal(4, Evaluator.Evaluate("1:30 + 2h + 30m"));
    [Fact] public void Complex_NestedOperations() => Assert.Equal(10, Evaluator.Evaluate("(1 + 2) * 2 + 4"));
    [Fact] public void Complex_MixedOperators() => Assert.Equal(8, Evaluator.Evaluate("2 * 3 + 6 / 3"));
    [Fact] public void Complex_TimeMultiplication() => Assert.Equal(3, Evaluator.Evaluate("1:30 * 2"));
    [Fact] public void Complex_LongExpression() => Assert.Equal(-16, Evaluator.Evaluate("1:30 + 2h + 30m + 4h - 1d")); // 1.5 + 2 + 0.5 + 4 - 24 = -16

    // ========== Edge Cases ==========
    [Fact] public void EdgeCase_SingleDigit() => Assert.Equal(5, Evaluator.Evaluate("5"));
    [Fact] public void EdgeCase_LeadingZero() => Assert.Equal(0.5, Evaluator.Evaluate("0:30"));
    [Fact] public void EdgeCase_DoubleNegation() => Assert.Equal(5, Evaluator.Evaluate("--5"));
    [Fact] public void EdgeCase_DecimalWithUnit() => Assert.Equal(1.5, Evaluator.Evaluate("90m"));
    [Fact] public void EdgeCase_ZeroMultiplication() => Assert.Equal(0, Evaluator.Evaluate("0 * 1000"));
    [Fact] public void EdgeCase_DecimalTime() => Assert.Equal(1.5, Evaluator.Evaluate("1.5h"));

    // ========== Invalid Input Handling ==========
    [Fact] public void Invalid_MissingClosingParenthesis_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate("(1+2"));
    [Fact] public void Invalid_TrailingToken_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate("1 2"));
    [Fact] public void Invalid_UnknownUnit_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate("1x"));
    [Fact] public void Invalid_NonFiniteResult_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate("1/0"));
    [Fact] public void Invalid_ExpressionTooLong_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate(new string('1', Evaluator.MaxExpressionLength + 1)));
    [Fact] public void Invalid_ExpressionTooComplex_Throws() => Assert.Throws<ParseException>(() => Evaluator.Evaluate(string.Concat(System.Linq.Enumerable.Repeat("1+", 1100)) + "1"));

    // ========== Compilation and Caching Tests ==========
    [Fact] public void Caching_CompiledExpressionReuse() 
    {
        var func1 = Evaluator.Compile("1:30 + 2h");
        var func2 = Evaluator.Compile("1:30 + 2h");
        Assert.Same(func1, func2); // Should return same cached instance
        Assert.Equal(3.5, func1());
    }

    [Fact] public void Caching_DifferentExpressionsNotCached()
    {
        var func1 = Evaluator.Compile("1:30 + 2h");
        var func2 = Evaluator.Compile("1:30 + 3h");
        Assert.NotSame(func1, func2);
    }
}
