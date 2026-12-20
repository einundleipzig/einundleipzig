// Smooth scrolling is handled by CSS (scroll-behavior in _sass/_general.scss).

// ------------------------------------------------------------------------
// fade in
// ------------------------------------------------------------------------
$(function() {
  var elements = document.querySelectorAll('.fade-in-element');

  if (elements.length === 0 || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  // An element appears once its top edge is 300px above the bottom of the window
  // and hides again when it is scrolled back below the window.
  var distanceFromBottomToAppear = 300;

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('js-fade-element-show');
      }
      else if (entry.boundingClientRect.top >= window.innerHeight) {
        entry.target.classList.remove('js-fade-element-show');
      }
    });
  }, { rootMargin: '0px 0px -' + distanceFromBottomToAppear + 'px 0px' });

  elements.forEach(function(element) {
    element.classList.add('js-fade-element-hide');
    observer.observe(element);
  });
});


// ------------------------------------------------------------------------
// sidebar affix at footer
// ------------------------------------------------------------------------
$(function() {
  $('#sidebaraffix').affix({
    offset: {
      top: 200,
      // Bootstrap calls this as a method of the offset object, so it must not
      // assign to `this` (that would replace the function with its first result).
      bottom: function() {
        return $('#footer').outerHeight(true) + $('#partner').outerHeight(true);
      }
    }
  });
});


// ------------------------------------------------------------------------
// Card flip
// ------------------------------------------------------------------------
$(function() {
  $('.flip').on('click', function() {
    var card = $(this).closest('.card');
    card.toggleClass('flipped');
    // a video on the hidden side must not keep playing
    card.find('video').each(function() { this.pause(); });
  });
});


// ------------------------------------------------------------------------
// Only one video plays at a time
// ------------------------------------------------------------------------
// media events don't bubble, so listen in the capture phase
document.addEventListener('play', function(event) {
  $('video').not(event.target).each(function() { this.pause(); });
}, true);

// ------------------------------------------------------------------------
// Background infos
// ------------------------------------------------------------------------
$(function() {
  $('.toggle-background-info').on('click', function() {
    $($(this).data('target')).toggleClass('hidden');
  });

  $('.background-info-close').on('click', function() {
    $(this).parent().toggleClass('hidden');
  });
});
