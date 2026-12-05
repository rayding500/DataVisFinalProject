Promise.all([
  d3.csv("fiction_deaths.csv"),
  d3.csv("media_franchises.csv"), 
  d3.csv("fiction_rankings.csv")
]).then(([deaths, franchises, rank]) => {
  
    const killCounts = d3.rollup(
      deaths,
    v => ({
     kills: v.length,
     records: v
  }),
    d => d.franchise_slug,
    d => d.killer
);

    const franchiseRevenue = d3.rollup(
        franchises,
        v => d3.sum(v, d => +d.revenue),
        d => d.franchise
    );

const rankLookup = new Map();

rank.forEach(d => {
    rankLookup.set(
        d.name,
        d.rank
    );
});

    const franchiseMap = {
  "star-wars": "Star Wars",
  "naruto": "Naruto",
  "pokemon": "Pokémon",
  "digimon": "Digimon",
  "westeros": "A Song of Ice and Fire /  Game of Thrones",
  "marvel": "Marvel Cinematic Universe",
  "dragon-ball": "Dragon Ball",
  "solo-leveling": null,
  "jujutsu-kaisen": null,
  "overlord": null,
  "one-punch-man": null
};

const chartData = [];

for (const [slug, killers] of killCounts) {
  const franchiseName = franchiseMap[slug];

  const revenue = franchiseRevenue.get(franchiseName);

  if (!revenue) {
  continue;
}

  const top5 = [...killers.entries()]
  .map(([killer, info]) => ({
    character: killer,
    kills: info.kills,
    records: info.records
  }))
    .sort((a, b) => b.kills - a.kills)
    .slice(0, 5);

    const characters = ["1", "2", "3", "4", "5"];

  chartData.push({
    franchise: franchiseName || slug,
    profit: franchiseRevenue.get(franchiseName) || 0,
    characters: top5
  });
}

chartData.sort((a, b) => b.profit - a.profit);

const filters = d3.select("#filters");

chartData.forEach(franchise => {
  const label = filters
    .append("label")
    .style("margin-right", "15px");

  label.append("input")
    .attr("type", "checkbox")
    .attr("value", franchise.franchise)
    .property("checked", true);

  label.append("span")
    .text(franchise.franchise);
});

const franchisesBox = [...new Set(chartData.map(d => d.franchise))];

let selectedFranchises = new Set(franchisesBox);

const filterDiv = d3.select("#filters");

franchisesBox.forEach(franchise => {

  const label = filterDiv.append("label")
    .style("margin-right", "12px");

  label.append("input")
    .attr("type", "checkbox")
    .property("checked", true)
    .on("change", function() {

      if (this.checked) {
        selectedFranchises.add(franchise);
      } else {
        selectedFranchises.delete(franchise);
      }

      updateChart();
    });

  label.append("span")
    .text(" " + franchise);
});

const globalMaxKills = d3.max(
  chartData.flatMap(d => d.characters),
  d => d.kills
);

d3.select("#popularity").html("");

const tooltip = d3.select("body")
  .append("div")
  .style("position", "absolute")
  .style("background", "white")
  .style("border", "1px solid black")
  .style("padding", "8px")
  .style("border-radius", "4px")
  .style("pointer-events", "none")
  .style("opacity", 0);


const container = d3.select("#popularity");


function buildTooltip(d) {

  const victims = d.records
    .slice(0, 5)
    .map(r =>
      `${r.victim} (${r.verdict})`
    )
    .join("<br>");

  return `
    <strong>${d.character}</strong><br>
    Total Kills: ${d.kills}<br>
    <b>Strength Ranking within Series:</b><b> #${rankLookup.get(d.character)}
    <hr>
    ${d.records.slice(0,5).map(r => `
      <b>Victim:</b> ${r.victim}<br>
      <b>Verdict:</b> ${r.verdict}<br>

    `).join("<br><br>")}
  `;
}

function render(selectedData) {
  d3.select("#popularity").html("");

const franchiseGroups = container
  .selectAll(".franchise")
  .data(selectedData)
  .join("div")
  .attr("class", "franchise")
  .style("margin-bottom", "40px");



// Specify the chart’s dimensions.
  const width = 1500;
  const height = 700;
  const marginTop = 10;
  const marginRight = 10;
  const marginBottom = 150;
  const marginLeft = 40;

  franchiseGroups
  .append("h3")
  .text(d =>
  `${d.franchise} ($${d.profit.toFixed(1)}B)`
  );


const svg = franchiseGroups
  .append("svg")
  .attr("width", 500)
  .attr("height", d => d.characters.length * 25 + 40);


const franchiseColor = d3.scaleOrdinal()
  .domain(selectedData.map(d => d.franchise))
  .range(d3.schemeTableau10);

svg.each(function(franchise) {

  const svg = d3.select(this);

  const chartHeight =
  franchise.characters.length * 25;

const x = d3.scaleLinear()
  .domain([0, globalMaxKills])
  .range([0, 400]);

const y = d3.scaleBand()
  .domain(d3.range(franchise.characters.length))
  .range([0, chartHeight])
  .padding(0.2);
    
const maxKills = d3.max(
  franchise.characters,
  d => d.kills
);

const color = d3.scaleLinear()
  .domain([0, maxKills])
  .range([
    d3.color(franchiseColor(franchise.franchise)).brighter(2),
    franchiseColor(franchise.franchise)
  ]);
  
svg.selectAll("rect")
    .data(franchise.characters)
    .join("rect")
    .attr("x", 200)
    .attr("y", (d, i) => y(i))
    .attr("width", d => x(d.kills))
    .attr("height", y.bandwidth())
    .attr("fill", d => color(d.kills))
    .attr("stroke", "black")
    .attr("stroke-width", 2)

  .on("mouseover", function(event, d) {
    tooltip
      .style("opacity", 1)
      .html(buildTooltip(d))
  })

  .on("mousemove", function(event) {
    tooltip
      .style("left", (event.pageX + 10) + "px")
      .style("top", (event.pageY - 20) + "px");
  })

  .on("mouseout", function() {
    tooltip.style("opacity", 0);
  });

    svg.selectAll(".label")
    .data(franchise.characters)
    .join("text")
    .attr("x", 195)
    .attr("y", (d, i) =>
  y(i) + y.bandwidth() / 2
)
    .attr("text-anchor", "end")
    .attr("dominant-baseline", "middle")
    .text(d => d.character);

      svg.selectAll(".value")
    .data(franchise.characters)
    .join("text")
    .attr("x",
      d => 155 + x(d.kills)
    )
    .attr("y", (d, i) =>
  y(i) + y.bandwidth() / 2
)
    .attr("dominant-baseline", "middle")
    .text(d => d.kills);
});
}

render(chartData);

d3.selectAll("#filters input")
  .on("change", function() {

    const selected = d3.selectAll("#filters input")
      .nodes()
      .filter(n => n.checked)
      .map(n => n.value);

    const filteredData = chartData.filter(
      d => selected.includes(d.franchise)
    );

    render(filteredData);
  });

});


