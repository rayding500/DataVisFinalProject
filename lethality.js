Promise.all([
    d3.csv("fiction_deaths.csv"),
    d3.csv("fiction_rankings.csv")
]).then(([deaths, rankings]) => {

    function titleCase(str) {
    return str
        .replace(/-/g, " ")
        .replace(/\b\w/g, c => c.toUpperCase());
}
    const franchiseData =
        d3.rollups(
            deaths,
            v => ({
                kills: v.length,

                deaths:
                    new Set(
                        v.map(d => d.victim)
                    ).size,

                characters:
                    new Set([
                        ...v.map(d => d.killer),
                        ...v.map(d => d.victim)
                    ]).size
            }),

            d => d.franchise_slug
        );

        const rankLookup = new Map();

rankings.forEach(d => {
    rankLookup.set(
        d.name,
        d.rank
    );
});

const chartData =
    d3.rollups(
        deaths,
        franchiseRows => {

            const killerCounts =
                d3.rollups(
                    franchiseRows,
                    v => v.length,
                    d => d.killer
                );

            const topKiller =
                killerCounts.sort(
                    (a,b) => b[1] - a[1]
                )[0];

            const totalKills =
                franchiseRows.length;

            return {
                franchise:
                    franchiseRows[0].franchise_slug,

                totalKills,

                topKiller: topKiller[0],

                topKills: topKiller[1],

                concentration:
                    topKiller[1] / totalKills
            };
        },
        d => d.franchise_slug
    )
    .map(d => d[1]);

chartData.sort(
    (a,b) =>
        b.concentration - a.concentration
);

const margin = {
    top: 80,
    right: 20,
    bottom: 40,
    left: 120
};
const width = 900;
const height = 600;

const svg = d3.select("#lethality")
    .html("")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

const x = d3.scaleLinear()
    .domain([
        0,
        d3.max(chartData,
            d => d.totalKills)
    ])
    .range([
        margin.left,
        width - margin.right
    ]);

const y = d3.scaleLinear()
    .domain([0,1])
    .range([
        height - margin.bottom,
        margin.top
    ]);

const radius = d3.scaleSqrt()
    .domain([
        0,
        d3.max(chartData,
            d => d.totalKills)
    ])
    .range([8,35])

const color = d3.scaleOrdinal()
    .domain(chartData.map(d => d.franchise))
    .range(d3.quantize(
        d3.interpolateRainbow,
        chartData.length
    ));

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

svg.selectAll("circle")
    .data(chartData)
    .join("circle")
    .attr("cx", d => x(d.totalKills))
    .attr("cy", d => y(d.concentration))
    .attr("r", d => radius(d.totalKills))
    .attr("fill", d => color(d.franchise))
    .attr("opacity", 0.7)

.on("mouseover", (event, d) => {

    tooltip
        .style("opacity", 1)
        .html(`
            <strong>${d.franchise}</strong><br>
            Total Kills: ${d.kills}<br>
            Total Deaths: ${d.deaths}<br>
            Characters: ${d.characters}
        `);


})
.on("mousemove", (event) => {
    tooltip
        .style("left", (event.pageX + 20) + "px")
        .style("top", (event.pageY - 60) + "px");
})

.on("mouseover", (event,d) => {

    tooltip
        .style("opacity",1)
        .html(`
            <strong>${titleCase(d.franchise)}</strong><br>
            Total Kills: ${d.totalKills}<br>
            Top Killer: ${d.topKiller}<br>
            Top Killer Kills: ${d.topKills}<br>
            Concentration:
            ${(d.concentration*100).toFixed(1)}%<br>
            Rank:
            ${rankLookup.get(d.topKiller)}
        `);
        })

const avgKills =
    d3.mean(chartData, d => d.kills);

const avgDeaths =
    d3.mean(chartData, d => d.deaths);

svg.append("g")
    .attr(
        "transform",
        `translate(0,${height - margin.bottom})`
    )
    .call(d3.axisBottom(x));

svg.append("g")
    .attr(
        "transform",
        `translate(${margin.left},0)`
    )
    .call(
        d3.axisLeft(y)
          .tickFormat(d3.format(".0%"))
    );

    });


