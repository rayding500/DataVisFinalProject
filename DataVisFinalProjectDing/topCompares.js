Promise.all([
  d3.csv("fiction_rankings.csv"),
  d3.csv("fiction_deaths.csv"),
d3.csv("fiction_rankings.csv")
]).then(([rankings, deaths, rank]) => {

  // Top-ranked character per franchise
  const topCharacters = rankings.filter(d => d.rank === "1");

  // Count kills by killer_id
  const killCounts = d3.rollup(
    deaths,
    v => v.length,
    d => d.killer_id
  );

const chartData = topCharacters.map(d => {

  const kills = deaths.filter(
    death => death.killer_id === d.entry_id
  );

  return {
    franchise: d.franchise,
    character: d.name,
    kills: kills.length,
    records: kills
  };
})

.sort((a, b) => d3.descending(a.kills, b.kills));

const rankLookup = new Map();

rank.forEach(d => {
    rankLookup.set(
        d.name,
        d.rank
    );
});

const tooltip = d3.select("body")
  .append("div")
  .style("position", "absolute")
  .style("background", "white")
  .style("border", "1px solid #999")
  .style("border-radius", "4px")
  .style("padding", "8px")
  .style("pointer-events", "none")
  .style("opacity", 0);


const margin = { top: 40, right: 40, bottom: 40, left: 220 };
const width = 1000;
const height = chartData.length * 30 + margin.top + margin.bottom;

const svg = d3.select("#topCompares")
  .append("svg")
  .attr("width", width)
  .attr("height", height);



  function updateChart() {

    svg.selectAll("*").remove();

    const filteredData = chartData.filter(
      d => selectedFranchises.has(d.franchise)
    );

  const x = d3.scaleLinear()
  .domain([0, d3.max(filteredData, d => d.kills)])
  .nice()
  .range([margin.left, width - margin.right]);

const y = d3.scaleBand()
  .domain(filteredData.map(d => d.franchise))
  .range([margin.top, height - margin.bottom])
  .padding(0.2);

const color = d3.scaleOrdinal()
  .domain(franchises)
  .range(d3.quantize(
    t => d3.interpolateRainbow(t),
    franchises.length
  ));

svg.selectAll("rect")
  .data(filteredData)
  .join("rect")
  .attr("x", x(0))
  .attr("y", d => y(d.franchise))
  .attr("width", d => x(d.kills) - x(0))
  .attr("height", y.bandwidth())
  .attr("fill", d => color(d.franchise))

    .on("mouseover", function(event, d) {

    const victims = d.records
      .map(r => `
        <div>
          <b>${r.victim}</b>
          (${r.verdict})
        </div>
      `)
      .join("");

    tooltip
      .style("opacity", 1)
      .html(`

        <strong>${d.character}</strong><br>
        ${victims}
      `);
  })

  .on("mousemove", function(event) {
    tooltip
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY + 10) + "px");
  })

  .on("mouseout", function() {
    tooltip.style("opacity", 0);
  });

svg.append("g")
  .attr("transform", `translate(0,${margin.top})`)
  .call(d3.axisTop(x));

svg.append("g")
  .attr("transform", `translate(${margin.left},0)`)
  .call(d3.axisLeft(y));

svg.selectAll(".label")
  .data(filteredData)
  .join("text")
  .attr("class", "label")
  .attr("x", d => x(d.kills) + 5)
  .attr("y", d => y(d.franchise) + y.bandwidth() / 2)
  .attr("dy", "0.35em")
  .text(d => `${d.kills} (${d.character})`);

  }

const franchises = [
  ...new Set(chartData.map(d => d.franchise))
].sort(d3.ascending);

let selectedFranchises = new Set(
  chartData
    .filter(d => d.kills > 0)
    .map(d => d.franchise)
);

const filterDiv = d3.select("#filters");

franchises.forEach(franchise => {

    const label = filterDiv.append("label");

    label.append("input")
      .attr("type", "checkbox")
      .property(
        "checked",
        selectedFranchises.has(franchise)
        )
      .on("change", function() {

        if (this.checked) {
          selectedFranchises.add(franchise);
        } else {
          selectedFranchises.delete(franchise);
        }

        updateChart();
      });

    label.append("span")
      .text(franchise);
  });

 
  updateChart();

});

