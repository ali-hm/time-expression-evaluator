
using Xunit;
using TimeExpression;
public class Tests
{
    [Fact] public void Units() => Assert.Equal(2, Evaluator.Evaluate("120m"));
    [Fact] public void Arithmetic() => Assert.Equal(7, Evaluator.Evaluate("1+2*3"));
}
