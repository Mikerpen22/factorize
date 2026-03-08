import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface InfoTooltipProps {
  term: string;
  side?: "top" | "bottom" | "left" | "right";
  className?: string;
}

const GLOSSARY: Record<string, string> = {
  "Ann. Ret": "Annualized Return — the geometric average yearly return of the factor, extrapolated from monthly data. Shows what you'd earn per year on average.",
  "Ann. Return": "Annualized Return — the geometric average yearly return of the factor, extrapolated from monthly data. Shows what you'd earn per year on average.",
  "Vol": "Volatility — the annualized standard deviation of monthly returns. Higher volatility means larger price swings and more risk.",
  "Ann. Volatility": "Annualized Volatility — the standard deviation of returns scaled to a yearly figure. Measures how wildly returns fluctuate.",
  "Sharpe": "Sharpe Ratio — return earned per unit of risk (volatility). Above 1.0 is good, above 2.0 is excellent. Negative means you're losing money.",
  "Sharpe Ratio": "Sharpe Ratio — return earned per unit of risk (volatility). Above 1.0 is good, above 2.0 is excellent. Negative means you're losing money.",
  "N": "Observations — the total number of monthly data points used in the calculation. More observations = more statistically reliable results.",
  "Factor Return Attribution": "Shows how much each factor contributed to returns in the most recent month. Positive bars mean the factor gained; negative bars mean it lost.",
  "Active Risk Decomposition": "Breaks down total portfolio risk to show which factors are driving the most volatility. Larger slices mean that factor contributes more to overall risk.",
  "% of Variance": "The proportion of total portfolio risk (variance) attributable to each factor. Helps identify which factors dominate your risk profile.",
  "Cumulative Factor Returns": "The growth of $1 invested in each factor over time. Shows how each factor has performed historically from start to end of the selected period.",
  "Factor Exposure Heatmap": "A color-coded grid showing factor intensity over time. Each cell's color represents a rolling Z-score — how unusual the factor's recent behavior is compared to its own history.",
  "Rolling Z-Score": "Measures how many standard deviations a factor's recent return is from its historical average. Values beyond ±2 are statistically unusual.",
  "R-Squared": "R² — the percentage of return variation explained by the factor model. 80% means the model captures 80% of what drives returns; the rest is unexplained.",
  "Adj. R-Squared": "Adjusted R² — a version of R-squared that penalizes adding more factors. Prevents overfitting by only rewarding factors that genuinely improve the model.",
  "Alpha (ann.)": "Jensen's Alpha — the annualized excess return not explained by factor exposures. Positive alpha suggests skill or an unmeasured return source; negative alpha suggests underperformance.",
  "Alpha t-stat": "Alpha T-Statistic — measures whether the alpha is statistically significant. Values above 2 or below −2 suggest the alpha is likely real, not due to randomness.",
  "Alpha p-value": "P-Value — the probability that the observed alpha occurred purely by chance. Below 0.05 (5%) is generally considered statistically significant.",
  "Info Ratio": "Information Ratio — the active return (alpha) divided by tracking error (residual volatility). Measures how consistently the unexplained returns are generated.",
  "Factor Loadings": "The regression coefficients showing how sensitive the portfolio is to each factor. A loading of 1.0 means 1:1 exposure; 0.5 means half the factor's movement.",
  "Intercept": "The expected return when all factor returns are zero. In a factor regression, this is mathematically the same as alpha — the unexplained component.",
  "Std Error": "Standard Error — measures the precision of each coefficient estimate. Smaller values mean the estimate is more reliable and tightly estimated.",
  "Sig.": "Statistical Significance — *** means p < 0.01 (very significant), ** means p < 0.05 (significant), * means p < 0.10 (marginally significant).",
  "Coefficient": "The regression coefficient (beta) for each factor. Shows the portfolio's sensitivity: a coefficient of 0.5 means a 1% factor move produces a 0.5% portfolio move.",
  "t-Stat": "T-Statistic — the coefficient divided by its standard error. Measures statistical significance. Values above 2 or below −2 indicate the relationship is likely real.",
  "p-Value": "P-Value — the probability of seeing this result if the true coefficient were zero. Lower is better: below 0.05 is significant, below 0.01 is highly significant.",
  "Rolling R-Squared": "How the model's explanatory power (R²) has changed over time using a rolling window. Drops suggest the factor relationships are shifting or breaking down.",
  "Factor Loading Trajectories": "How each factor's regression coefficient has changed over time. Shifting loadings mean the portfolio's exposure to that factor is evolving.",
  "Rolling t-Statistics": "How statistically significant each factor loading has been over time. Lines crossing the ±1.96 threshold indicate the factor was significant at that point.",
  "Confidence Score": "An aggregate score combining sample size adequacy and data recency. Higher scores mean the statistical estimates are more trustworthy.",
  "Mean (%/mo)": "Average Monthly Return — the arithmetic mean of all monthly returns for the factor. Shows the typical monthly gain or loss.",
  "Std (%/mo)": "Monthly Standard Deviation — the volatility of monthly returns. Higher values mean the factor's monthly performance is less predictable.",
  "95% CI": "95% Confidence Interval — the range where the true average return likely falls. If we repeated the analysis 100 times, 95 of those ranges would contain the true value.",
  "95% CI Lower": "The lower bound of the 95% confidence interval for the mean return. The true average return is very unlikely to be below this value.",
  "95% CI Upper": "The upper bound of the 95% confidence interval for the mean return. The true average return is very unlikely to be above this value.",
  "Factor Correlation Matrix": "Shows how factor returns move together. +1.0 means they move in lockstep; −1.0 means perfectly opposite; 0 means independent. Low correlations provide better diversification.",
  "Data Source Status": "Shows the freshness and health of each data feed. Green means recently updated; yellow means slightly stale; red means outdated or erroring.",
  "Factor Confidence Scores": "A bar chart ranking how statistically reliable each factor's data is, based on sample size and how recently the data was updated.",
  "Sortino Ratio": "Like Sharpe, but only penalizes downside volatility (losses). Ignores upside volatility since investors don't mind upward surprises. Higher is better.",
  "Calmar Ratio": "Annualized return divided by the worst peak-to-trough decline. Measures how well returns compensate for the worst possible experience.",
  "Max Drawdown": "The largest peak-to-trough decline before a new high. If a $100 investment dropped to $70 before recovering, the max drawdown is −30%.",
  "DD Duration": "Drawdown Duration — how many months the strategy spent below its previous peak. Longer durations test investor patience.",
  "Skewness": "Measures the asymmetry of the return distribution. Negative skew means occasional large losses with frequent small gains — the opposite of what investors prefer.",
  "Kurtosis": "Measures how 'fat' the tails of the distribution are. High kurtosis means extreme events (crashes or spikes) happen more often than a normal distribution predicts.",
  "VaR (95%)": "Value at Risk — the maximum expected monthly loss with 95% confidence. A VaR of −5% means there's only a 5% chance of losing more than 5% in a given month.",
  "CVaR (95%)": "Conditional VaR (Expected Shortfall) — the average loss in the worst 5% of months. Answers: 'When things go really bad, how bad do they get on average?'",
  "Tx Cost (bps)": "Transaction Cost in basis points. 1 basis point = 0.01%. These costs are deducted at each rebalance to simulate real-world trading friction.",
  "VIX Regime Analysis": "Segments factor performance by market fear levels (VIX). Shows how factors behave differently in calm markets (VIX < 15), normal markets (15–25), and stressed markets (> 25).",
  "Drawdown Profile": "A chart showing how far below its all-time high the investment has been at each point in time. Deeper and longer drawdowns indicate higher risk.",
  "Rolling 12M Sharpe Ratio": "The Sharpe ratio calculated on a rolling 12-month basis. Shows how risk-adjusted performance has varied over time — useful for spotting regime changes.",
  "Cumulative Return": "The total growth of an investment over time, compounding all monthly returns. Shows the overall trajectory and final outcome of the strategy.",
  "Diversification Score": "Measures how independent (orthogonal) the selected factors are. 100 = fully independent factors providing maximum diversification; 0 = all factors move together.",
  "Orthogonality": "The degree to which factor returns are uncorrelated. Orthogonal factors provide unique, non-overlapping risk premia — ideal for portfolio construction.",
  "Factor Network Graph": "A force-directed visualization where distance represents correlation strength and node size represents volatility. Closer nodes are more correlated; distant nodes are independent.",
  "Pairwise Correlations": "The correlation coefficient between every pair of factors, ranked by strength. Shows which factor pairs overlap most and which are most independent.",
  "Macro Indicators": "Economic data from the Federal Reserve (FRED) that provides context for factor behavior — including volatility (VIX), interest rates, inflation, and market levels.",
  "Observations": "The total number of monthly data points used in the calculation. More observations provide more statistically reliable and stable estimates.",
  "Rolling t-Statistics": "How statistically significant each factor loading has been over time. Lines crossing the ±1.96 threshold indicate the factor was significant at that point.",
  "Factor Loading Trajectories": "How each factor's regression coefficient has evolved over time using a rolling window. Shifting loadings indicate changing factor exposures.",
  "Factor Return Statistics": "Summary statistics for each Fama-French factor, showing average returns, volatility, confidence intervals, and data coverage.",
  "Thematic Factors": "Industry and thematic ETF return series sourced from Yahoo Finance. These use real ETF monthly returns as factor proxies — the same approach used by quant Twitter/FinTwit.",
  "Technology": "Tech-focused thematic factors: semiconductors (SMH), software/SaaS (IGV), Nasdaq 100 (QQQ), disruptive innovation (ARKK), robotics & AI (BOTZ).",
  "Healthcare": "Biotech and healthcare factor proxies: equal-weighted biotech (XBI) and large-cap biotech (IBB).",
  "Clean Energy": "Clean energy transition factors: solar (TAN), broad clean energy (ICLN), uranium/nuclear (URA), lithium & batteries (LIT).",
  "Sectors": "Traditional sector factors: financials (XLF), regional banks (KRE), industrials (XLI), consumer discretionary (XLY), staples (XLP), aerospace & defense (ITA), infrastructure (PAVE).",
  "Commodities": "Commodity-linked factors: energy (XLE), gold miners (GDX), silver (SLV). Provide inflation hedging and real asset exposure.",
  "Alternatives": "Alternative asset class proxies: real estate/REITs (VNQ) and bitcoin strategy (BITO).",
  "International": "International/EM factors: broad emerging markets (EEM) and China internet (KWEB).",
};

export function InfoTooltip({ term, side = "top", className = "" }: InfoTooltipProps) {
  const description = GLOSSARY[term];
  if (!description) return null;

  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <span
          className={`inline-flex items-center cursor-help ${className}`}
          data-testid={`info-${term.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
        >
          <Info className="w-3 h-3 text-muted-foreground/50 hover:text-blue-400 transition-colors" />
        </span>
      </TooltipTrigger>
      <TooltipContent
        side={side}
        className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3"
      >
        <div className="font-medium text-blue-400 mb-1">{term}</div>
        <div>{description}</div>
      </TooltipContent>
    </Tooltip>
  );
}

export function InfoLabel({ term, children, side = "top", className = "" }: InfoTooltipProps & { children: React.ReactNode }) {
  const description = GLOSSARY[term];

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {children}
      {description && (
        <Tooltip delayDuration={150}>
          <TooltipTrigger asChild>
            <span
              className="inline-flex cursor-help"
              data-testid={`info-${term.toLowerCase().replace(/[^a-z0-9]/g, "-")}`}
            >
              <Info className="w-3 h-3 text-muted-foreground/50 hover:text-blue-400 transition-colors" />
            </span>
          </TooltipTrigger>
          <TooltipContent
            side={side}
            className="max-w-xs text-xs leading-relaxed bg-[hsl(220,18%,10%)] border-[hsl(220,14%,20%)] text-[hsl(210,20%,85%)] p-3"
          >
            <div className="font-medium text-blue-400 mb-1">{term}</div>
            <div>{description}</div>
          </TooltipContent>
        </Tooltip>
      )}
    </span>
  );
}
