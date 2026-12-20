// Chord diagram of the moves between the Ortsteile (included by
// _includes/visualizations/umzugsmatrix.html).
// Needs d3 v3. The data URLs come from data attributes on #binnenwanderung.
//
// concept taken from http://stackoverflow.com/a/21923560
(function() {
  var container = d3.select('#binnenwanderung');
  var neighborhoodsUrl = container.attr('data-stadtteile');
  var yearUrl = container.attr('data-year-url');

  var slider = document.getElementById('slider');
  var yearLabel = document.getElementById('range');

  // define parameters and tools
  var margin = {top: 10, left: 10, bottom: 10, right: 10};
  var width = parseInt(container.style('width')) - margin.left - margin.right;
  var height = width;
  var outerRadius = Math.min(width, height) / 2 - 130;
  var innerRadius = outerRadius - 18;

  // create the arc path data generator for the groups
  var arc = d3.svg.arc()
    .innerRadius(innerRadius)
    .outerRadius(outerRadius);

  // create the chord path data generator for the chords
  var chordPath = d3.svg.chord()
    .radius(innerRadius);

  var neighborhoodColors = {'Mitte': '#e41a1c', 'Nordost': '#377eb8', 'Ost': '#4daf4a', 'Südost': '#984ea3', 'Süd': '#ff7f00', 'Südwest': '#B2B200', 'West': '#a65628', 'Alt-West': '#f781bf', 'Nordwest': '#999', 'Nord': '#000'};

  var mode = 'received'; // or 'sent'
  var year = slider.value;

  // what the chart currently shows; the controls go back to this if loading fails
  var shown = {year: year, mode: mode};

  var lastLayout; // store layout between updates
  var nameByIndex = [];
  var colorByIndex = [];

  var requestId = 0; // to ignore responses that arrive out of order

  var tooltip = d3.select('body').append('div')
    .attr('class', 'binnenwanderung_tooltip')
    .style('opacity', 0);

  // the entire graphic is drawn within this <g> element, so all coordinates
  // are relative to the center of the circle
  var g = container.append('svg')
    .attr('width', width)
    .attr('height', height)
    .append('g')
    .attr('id', 'circle')
    .attr('transform', 'translate(' + width / 2 + ',' + height / 2 + ')');

  // this circle is set in CSS to be transparent but to respond to mouse events.
  // It ensures that the <g> responds to all mouse events within the area, even
  // after chords are faded out.
  g.append('circle')
    .attr('r', outerRadius);

  /**
   * define the default chord layout parameters within a function that returns a new layout object;
   * that way, you can create multiple chord layouts that are the same except for the data.
   *
   * @return {object} default d3 chord layout
   */
  function getDefaultLayout() {
    return d3.layout.chord()
      .padding(0.03)
      .sortSubgroups(d3.descending)
      .sortChords(d3.ascending);
  }

  /**
   * Wraps a loader so that every key is only requested once: callers that
   * arrive while the request is still running wait for it, later ones get the
   * result right away. Failed requests are not kept, so they can be retried.
   *
   * @param {function} load function(key, callback(error, result))
   * @return {function} function(key, callback(error, result))
   */
  function once(load) {
    var results = {};
    var waiting = {};

    return function(key, callback) {
      if (key in results) {
        return callback(null, results[key]);
      }

      if (key in waiting) {
        return waiting[key].push(callback);
      }

      waiting[key] = [callback];

      load(key, function(error, result) {
        var callbacks = waiting[key];
        delete waiting[key];

        if (!error) {
          results[key] = result;
        }

        callbacks.forEach(function(callback) {
          callback(error, result);
        });
      });
    };
  }

  /**
   * Loads the Ortsteile with their areas
   */
  var loadNeighborhoods = once(function(key, callback) {
    d3.text(neighborhoodsUrl, function(error, text) {
      callback(error, error ? null : d3.csv.parse(text));
    });
  });

  /**
   * Turns the CSV of a year into the matrices the layout needs
   *
   * @param {string} text CSV, one row per Ortsteil, one column per target
   * @param {array} neighborhoods the Ortsteile with their areas
   * @return {object} names, colors, sent (matrix as in the CSV) and received (its transposition)
   */
  function parseYear(text, neighborhoods) {
    var rows = d3.csv.parseRows(text);
    var names = [];
    var colors = [];
    var sent = [];
    var received = [];
    var i, j;

    for (i = 1; i < rows.length; i++) {
      names[i - 1] = rows[i][0];
      sent[i - 1] = [];

      for (j = 1; j < rows[i].length; j++) {
        var value = rows[i][j];

        // "ausgepunktete" and empty values are 0, thousands are separated by commas
        sent[i - 1][j - 1] = (!value || value === '.') ? 0 : parseFloat(String(value).replace(/,/g, ''));
      }
    }

    // find out colors
    for (j = 0; j < neighborhoods.length; j++) {
      for (i = 0; i < sent.length; i++) {
        if (neighborhoods[j].country === names[i]) {
          colors[i] = neighborhoodColors[neighborhoods[j].continent];
        }
      }
    }

    // transposing the matrix for the received totals
    for (i = 0; i < sent.length; i++) {
      received[i] = [];
      for (j = 0; j < sent[i].length; j++) {
        received[i][j] = sent[j][i];
      }
    }

    return {names: names, colors: colors, sent: sent, received: received};
  }

  /**
   * Loads and parses the data of a year
   */
  var loadYear = once(function(year, callback) {
    loadNeighborhoods('stadtteile', function(error, neighborhoods) {
      if (error) {
        return callback(error);
      }

      d3.text(yearUrl + year + '.csv', function(error, text) {
        callback(error, error ? null : parseYear(text, neighborhoods));
      });
    });
  });

  /**
   * Marks the button of the selected direction
   */
  function showMode() {
    d3.select('#umzugsmatrix_received').classed('active', mode === 'received');
    d3.select('#umzugsmatrix_sent').classed('active', mode === 'sent');
  }

  /**
   * Draws the diagram for the selected year and mode
   */
  function show() {
    var id = ++requestId;

    loadYear(year, function(error, data) {
      if (id !== requestId) {
        // a newer selection is already on its way
        return;
      }

      if (error) {
        console.error('Umzugsmatrix: Daten konnten nicht geladen werden', error);

        // the chart did not change, so the controls must not change either
        year = shown.year;
        mode = shown.mode;
        slider.value = year;
        showYear();
        showMode();
        return;
      }

      shown = {year: year, mode: mode};
      nameByIndex = data.names;
      colorByIndex = data.colors;
      updateChords(mode === 'sent' ? data.sent : data.received, mode);
    });
  }

  /**
   * Create OR update a chord layout from a data matrix
   *
   * @param {array} matrix moves from the row to the column
   * @param {string} matrixMode 'sent' or 'received', what the matrix contains
   */
  function updateChords(matrix, matrixMode) {

    /* Compute chord layout. */
    var layout = getDefaultLayout(); // create a new layout object
    layout.matrix(matrix);

    /* Create/update "group" elements */
    var groupG = g.selectAll('g.group')
      .data(layout.groups(), function(d) {
        return d.index;
        // use a key function in case the
        // groups are sorted differently between updates
      });

    groupG.exit()
      .transition()
      .duration(500)
      .attr('opacity', 0)
      .remove(); // remove after transitions are complete

    var newGroups = groupG.enter().append('g')
      .attr('class', 'group');
    // the enter selection is stored in a variable so we can
    // enter the <path>, <text>, and <title> elements as well

    // create the title tooltip for the new groups
    newGroups
      .on('mouseover', function(p) {
        tooltip.transition()
          .duration(200)
          .style('opacity', .9);

        tooltip
          .html(parseInt(p.value) + ' Personen sind aus/nach ' + nameByIndex[p.index] + ' weggezogen/zugezogen')
          .style('left', d3.event.pageX + 'px')
          .style('top', (d3.event.pageY - 28) + 'px');
      })
      .on('mouseout', function() {
        tooltip.transition()
          .duration(500)
          .style('opacity', 0);
      });

    // create the arc paths and set the constant attributes
    // (those based on the group index, not on the value)
    newGroups.append('path')
      .attr('id', function(d) {
        return 'group' + d.index;
        // using d.index and not i to maintain consistency
        // even if groups are sorted
      })
      .style('fill', function(d) {
        return colorByIndex[d.index];
      });

    // update the paths to match the layout
    groupG.select('path')
      .transition()
      .duration(500)
      .attr('opacity', 0.5) // optional, just to observe the transition
      .attrTween('d', arcTween(lastLayout))
      .transition().duration(100).attr('opacity', 1); // reset opacity

    // create the group labels
    newGroups.append('text')
      .attr('dy', '.35em')
      .attr('color', '#fff')
      .text(function(d) {
        return nameByIndex[d.index];
      });

    // position group labels to match layout
    groupG.select('text')
      // remove selection and highlight
      .classed('selected highlighted', false)

      // do transition
      .transition()
      .duration(500)
      .attr('transform', function(d) {
        d.angle = (d.startAngle + d.endAngle) / 2;
        // store the midpoint angle in the data object

        return 'rotate(' + (d.angle * 180 / Math.PI - 90) + ')' +
          ' translate(' + (innerRadius + 26) + ')' +
          (d.angle > Math.PI ? ' rotate(180)' : ' rotate(0)');
        // include the rotate zero so that transforms can be interpolated
      })
      .attr('text-anchor', function(d) {
        return d.angle > Math.PI ? 'end' : 'begin';
      });

    /* Create/update the chord paths */
    var chordPaths = g.selectAll('path.chord')
      .data(layout.chords(), chordKey);
    // specify a key function to match chords between updates

    // create the new chord paths
    chordPaths.enter()
      .append('path')
      .attr('class', 'chord');

    // handle exiting paths:
    chordPaths.exit().transition()
      .duration(500)
      .attr('opacity', 0)
      .remove();

    // update the path shape
    chordPaths.transition()
      .duration(500)
      .attr('opacity', 0.5) // optional, just to observe the transition
      .style('fill', function(d) {
        return colorByIndex[d.source.index];
      })
      .style('stroke', function(d) {
        return colorByIndex[d.source.index];
      })
      .style('visibility', 'hidden')
      .attrTween('d', chordTween(lastLayout))
      .transition().duration(100).attr('opacity', 1); // reset opacity

    // add the highlight function if a neighborhood is clicked
    groupG
      .on('click', function(d) {

        // reset the circle: make all chords invisible and remove selected and highlighted classes from text
        chordPaths
          .classed('source', false)
          .style('visibility', 'hidden')
          .on('mouseover', null)
          .on('mouseout', null);

        groupG
          .selectAll('text')
          .classed('selected highlighted', false);

        // add selected class to clicked neighborhood label
        d3.select(this)
          .select('text')
          .classed('selected', true);

        // the Ortsteil on the other end of a chord
        function other(p) {
          return nameByIndex[d.index] === nameByIndex[p.target.index] ? p.source.index : p.target.index;
        }

        // make visible all relevant chords
        chordPaths
          .filter(function(p) {
            // show all chords in relation to selected neighborhood (regardless of target and source)
            return (p.source.index === d.index && p.source.value != 0) || (p.target.index === d.index && p.target.value !== 0);
          })
          .classed('source', true)
          .style('visibility', 'visible')
          // update colors on click
          .style('fill', function(p) {
            return colorByIndex[other(p)];
          })
          .style('stroke', function(p) {
            return colorByIndex[other(p)];
          })
          .on('mouseover', function(p) {
            tooltip.transition()
              .duration(200)
              .style('opacity', .9);

            // matrix data is accessed directly to bypass confusing d3.js source/target-handling
            var count = matrix[d.index][other(p)];
            var content = matrixMode === 'sent' ?
              nameByIndex[d.index] + ' nach ' + nameByIndex[other(p)] + ': ' + count :
              nameByIndex[other(p)] + ' nach ' + nameByIndex[d.index] + ': ' + count;

            tooltip
              .html(content)
              .style('left', d3.event.pageX + 'px')
              .style('top', (d3.event.pageY - 28) + 'px');
          })
          .on('mouseout', function() {
            tooltip.transition()
              .duration(500)
              .style('opacity', 0);
          });

      });

    lastLayout = layout; // save for next update
  }

  /**
   * this function will be called once per update cycle
   */
  function arcTween(oldLayout) {
    // create a key:value version of the old layout's groups array so we can easily find the matching group even if
    // the group index values don't match the array index (because of sorting)
    var oldGroups = {};
    if (oldLayout) {
      oldLayout.groups().forEach(function(groupData) {
        oldGroups[groupData.index] = groupData;
      });
    }

    return function(d) {
      var tween;
      var old = oldGroups[d.index];
      if (old) { // there's a matching old group
        tween = d3.interpolate(old, d);
      }
      else {
        // create a zero-width arc object
        var emptyArc = {startAngle: d.startAngle,
          endAngle: d.startAngle};
        tween = d3.interpolate(emptyArc, d);
      }

      return function(t) {
        return arc(tween(t));
      };
    };
  }

  /**
   * create a key that will represent the relationship between these two groups *regardless* of which group is called 'source' and which 'target'
   */
  function chordKey(data) {
    return (data.source.index < data.target.index) ?
      data.source.index + '-' + data.target.index :
      data.target.index + '-' + data.source.index;
  }

  /**
   * this function will be called once per update cycle
   */
  function chordTween(oldLayout) {
    // create a key:value version of the old layout's chords array so we can easily find the matching chord (which may
    // not have a matching index)
    var oldChords = {};

    if (oldLayout) {
      oldLayout.chords().forEach(function(chordData) {
        oldChords[chordKey(chordData)] = chordData;
      });
    }

    return function(d) {
      // this function will be called for each active chord
      var tween;
      var old = oldChords[chordKey(d)];
      if (old) {
        // old is not undefined, i.e. there is a matching old chord value

        // check whether source and target have been switched:
        if (d.source.index !== old.source.index) {
          // swap source and target to match the new data
          old = {
            source: old.target,
            target: old.source
          };
        }

        tween = d3.interpolate(old, d);
      }
      else {
        // create a zero-width chord object
        var emptyChord = {
          source: {startAngle: d.source.startAngle,
            endAngle: d.source.startAngle},
          target: {startAngle: d.target.startAngle,
            endAngle: d.target.startAngle}
        };
        tween = d3.interpolate(emptyChord, d);
      }

      return function(t) {
        // this function calculates the intermediary shapes
        return chordPath(tween(t));
      };
    };
  }

  /* year slider */
  function showYear() {
    yearLabel.textContent = slider.value;
  }

  slider.addEventListener('input', showYear);
  showYear();

  d3.select('#slider').on('change', function() {
    year = this.value;
    show();
  });

  /* buttons for the direction of the moves */
  function selectMode(newMode) {
    mode = newMode;
    showMode();
    show();
  }

  d3.select('#umzugsmatrix_sent').on('click', function() {
    selectMode('sent');
  });

  d3.select('#umzugsmatrix_received').on('click', function() {
    selectMode('received');
  });

  show();
})();
