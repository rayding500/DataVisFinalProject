d3.csv("fiction_citations.csv").then(function(data) {

data = data.filter(d => d.confidence !== "scaled");

    const heatmapData = d3.rollups(
        data,
        v => v.length,
        d => d.franchise_slug,
        d => d.confidence
    );

const chartData = [];

heatmapData.forEach(([franchise, confidences]) => {
    confidences.forEach(([confidence, count]) => {
        chartData.push({
            franchise,
            confidence,
            count
        });
    });
});

const margin = {
    top: 80,
    right: 20,
    bottom: 40,
    left: 120
};
const width = 900;
const height = 600;

const svg = d3.select("#confidenceChart")
    .html("")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

const confidenceLevels = [
    "shown",
    "stated",
];

const x = d3.scaleBand()
    .domain(confidenceLevels)
    .range([margin.left, width - margin.right])
    .padding(0.05);

const franchiseTotals =
    d3.rollups(
        data,
        v => v.length,
        d => d.franchise_slug
    )
    .sort((a,b)=>b[1]-a[1]);

const franchises =
    franchiseTotals.map(d=>d[0]);

const y = d3.scaleBand()
    .domain(franchises)
    .range([margin.top, height - margin.bottom])
    .padding(0.05);

const maxCount =
    d3.max(chartData, d => d.count);

const color = d3.scaleSequential()
    .domain([0, maxCount])
    .interpolator(d3.interpolateViridis);

svg.selectAll("rect")
    .data(chartData)
    .join("rect")
    .attr("x", d => x(d.confidence))
    .attr("y", d => y(d.franchise))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("fill", d => color(d.count))
    .on("mouseover", (event, d) => {
        tooltip
            .style("opacity", 1)
            .html(`
    <strong>${d.franchise}</strong><br>
    Confidence: ${d.confidence}<br>
    Citations: ${d.count}
`)
    })
    .on("mousemove", (event) => {
        tooltip
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY + 10) + "px");
    })
    .on("mouseout", () => {
        tooltip.style("opacity", 0);
    });

const legendWidth = 200;
const legendHeight = 15;

const legendScale = d3.scaleLinear()
    .domain([0, maxCount])
    .range([0, legendWidth]);

const legend = svg.append("g")
    .attr(
        "transform",
        `translate(${width - 260},20)`
    );


const defs = svg.append("defs");

const gradient = defs.append("linearGradient")
    .attr("id", "heatGradient");

gradient.append("stop")
    .attr("offset", "0%")
    .attr("stop-color", color(0));

gradient.append("stop")
    .attr("offset", "100%")
    .attr("stop-color", color(maxCount));

legend.append("rect")
    .attr("width", legendWidth)
    .attr("height", legendHeight)
    .style("fill", "url(#heatGradient)");

legend.append("g")
    .attr("transform",
        `translate(0,${legendHeight})`)
    .call(
        d3.axisBottom(legendScale)
            .ticks(5)
    );

legend.append("text")
    .attr("x", 0)
    .attr("y", -5)
    .text("Citation Count")
    .style("font-size", "12px");

svg.append("g")
    .attr("transform",
        `translate(0,${margin.top})`)
    .call(d3.axisTop(x));

svg.append("g")
    .attr("transform",
        `translate(${margin.left},0)`)
    .call(d3.axisLeft(y))
    .selectAll("text")
    .text(d =>
        d
            .replace(/-/g, " ")
            .replace(/\b\w/g, c => c.toUpperCase())
    );

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0)

});
