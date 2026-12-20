// Map of the population development per Ortsteil (included by
// _includes/visualizations/bevoelkerungsentwicklung.html).
// Needs d3 v3 and colorbrewer. The data URLs come from data attributes on
// #map_bevoelkerungsentwicklung.
(function() {
  var mapElement = d3.select('#map_bevoelkerungsentwicklung');

  // each button shows one column of the CSV
  var metrics = [
    {button: '#bevoelkerungsentwicklunggesamt', column: 'Saldo Einwohner Wachstum Prozent'},
    {button: '#einwohnerwachstum', column: 'Saldo Zu- und Wegzüge in Prozent'},
    {button: '#saldogeburtensterbefaelle', column: 'Saldo aus Geburten und Sterbefällen in Prozent'}
  ];

  // greyed out because of a change of the area boundaries
  var excluded = ['Heiterblick', 'Engelsdorf'];

  var margin = {top: 10, left: 10, bottom: 10, right: 10};
  var mapRatio = 1;
  var width, height;

  var projection = d3.geo.mercator().center([12.37475113, 51.340333333333]);
  var path = d3.geo.path().projection(projection);

  var colors = d3.scale.quantile().range(colorbrewer.RdBu[5]);

  var map = mapElement.append('svg');

  var tooltip = d3.select('body').append('div')
    .attr('class', 'bevoelkerungsentwicklung_tooltip')
    .style('opacity', 0);

  var legend = d3.select('#legend_bevoelkerungsentwicklung')
    .append('ul')
    .attr('class', 'list-inline');

  /**
   * Fits the map to the width of its container
   */
  function resize() {
    width = parseInt(mapElement.style('width')) - margin.left - margin.right;
    height = width * mapRatio;

    projection
      .translate([width / 2, height / 2])
      .scale(width * 160);

    map
      .style('width', width + 'px')
      .style('height', height + 'px');

    map.selectAll('.ortsteil').attr('d', path);
  }

  /**
   * Creates the map once the geometries and the data are loaded
   *
   * @param {Error} error
   * @param {object} ot GeoJSON of the Ortsteile
   * @param {array} rows rows of the CSV
   */
  function render(error, ot, rows) {
    if (error) {
      console.error('Bevölkerungsentwicklung: Daten konnten nicht geladen werden', error);
      return;
    }

    var data = {};
    rows.forEach(function(row) {
      data[row.Gebiet] = row;
    });

    var current = metrics[0];

    function value(d) {
      return data[d.properties.Name][current.column];
    }

    var ortsteile = map.selectAll('path')
      .data(ot.features)
      .enter()
      .append('path')
      .attr('class', 'ortsteil')
      .attr('d', path)
      .on('mouseover', function(d) {
        tooltip.transition()
          .duration(200)
          .style('opacity', .9);

        tooltip
          .html('<h4>' + d.properties.Name + '</h4> Saldo: ' + value(d) + '%')
          .style('left', d3.event.pageX + 'px')
          .style('top', (d3.event.pageY - 28) + 'px');
      })
      .on('mouseout', function() {
        tooltip.transition()
          .duration(500)
          .style('opacity', 0);
      });

    /**
     * Shows the given metric: colors, legend and button state
     */
    function showMetric(metric) {
      current = metric;

      colors.domain(d3.extent(d3.values(data), function(d) { return +d[metric.column]; }));

      ortsteile.style('fill', function(d) {
        return excluded.indexOf(d.properties.Name) >= 0 ? '#999' : colors(value(d));
      });

      legend.selectAll('li.key').remove();

      legend.selectAll('li.key')
        .data(colors.range())
        .enter().append('li')
        .attr('class', 'key')
        .style('border-top-color', String)
        .text(function(d) {
          // lower bound of the class, rounded to two decimals
          return d3.format('.2f')(colors.invertExtent(d)[0]) + '%';
        });

      metrics.forEach(function(m) {
        d3.select(m.button).classed('disabled', m === metric);
      });
    }

    metrics.forEach(function(metric) {
      d3.select(metric.button).on('click', function() {
        showMetric(metric);
      });
    });

    showMetric(current);
  }

  resize();

  d3.select(window).on('resize.bevoelkerungsentwicklung', resize);

  d3.queue()
    .defer(d3.json, mapElement.attr('data-ot'))
    .defer(d3.csv, mapElement.attr('data-data'))
    .await(render);
})();
