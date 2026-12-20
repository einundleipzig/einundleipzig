// Map of the rents in Leipzig (included by _includes/visualizations/mietkarte.html).
// Needs Leaflet, d3 v3 and colorbrewer. The view and the data URLs come from
// data attributes on #map_mietkarte.
(function() {
  var element = document.getElementById('map_mietkarte');

  var map = L.map(element, {preferCanvas: true})
    .setView([+element.dataset.lat, +element.dataset.lng], +element.dataset.zoom);

  map.scrollWheelZoom.disable();

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);

  var neuvermietungen = L.layerGroup();
  var bestandsmieten = L.layerGroup();

  // colors (colorbrewer)
  var colors = d3.scale.quantize()
    .range(colorbrewer.YlOrRd[5]);

  var legend = d3.select('#mietkarte_legend')
    .append('ul')
    .attr('class', 'list-inline');

  /**
   * Adds every row as a circle with a popup to a layer
   *
   * @param {array} rows rows of the CSV
   * @param {L.LayerGroup} layer target layer
   * @param {number} fillOpacity opacity of the circles
   */
  function addPoints(rows, layer, fillOpacity) {
    rows.forEach(function(d) {
      var circleMarker = L.circleMarker([+d.lat, +d.lon], {
        radius: 5,
        stroke: true,
        color: 'black',
        weight: 1,
        opacity: 1,
        fillColor: colors(+d.europrom2),
        fillOpacity: fillOpacity
      });

      circleMarker.bindPopup('<em>Erhobene Fläche:</em> ' + d.flaeche + 'm² <br> <em>Euro pro m² (Kaltmiete):</em> ' + d3.format('.2f')(d.europrom2));

      layer.addLayer(circleMarker);
    });
  }

  // show everything by default
  map.addLayer(neuvermietungen);
  map.addLayer(bestandsmieten);

  // Both files share one color scale, so it must be set before either is drawn
  d3.queue()
    .defer(d3.csv, element.dataset.neuvermietungen)
    .defer(d3.csv, element.dataset.bestandsmieten)
    .await(function(error, neuvermietungenRows, bestandsmietenRows) {
      if (error) {
        console.error('Mietkarte: Daten konnten nicht geladen werden', error);
        return;
      }

      // the legend (and so the scale) is based on the Neuvermietungen
      colors.domain(d3.extent(neuvermietungenRows, function(d) { return +d.europrom2; }));

      addPoints(neuvermietungenRows, neuvermietungen, 0.9);
      addPoints(bestandsmietenRows, bestandsmieten, 0.8);

      legend.selectAll('li.key')
        .data(colors.range())
        .enter().append('li')
        .attr('class', 'key')
        .style('border-top-color', String)
        .text(function(d) {
          // lower bound of the class
          return d3.format('.1f')(colors.invertExtent(d)[0]) + '0€';
        });
    });
})();
