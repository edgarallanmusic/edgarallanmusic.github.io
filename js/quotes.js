/* Lines from the books behind the records. They sit in the flow of the page
   and fade as they enter and leave the viewport. */
(function () {
  var lines = [
    {
      text: "I can think. I can wait. I can fast.",
      cite: "Hermann Hesse, Siddhartha"
    },
    {
      text: "Big Brother is watching you.",
      cite: "George Orwell, Nineteen Eighty-Four"
    },
    {
      text: "Who controls the past controls the future: who controls the present controls the past.",
      cite: "George Orwell, Nineteen Eighty-Four"
    },
    {
      text: "The nocturnal visitor was no other than himself—Mr. Golyadkin himself, another Mr. Golyadkin, but absolutely the same as himself.",
      cite: "Fyodor Dostoevsky, The Double, translated by Constance Garnett"
    },
    {
      text: "My God, a whole moment of happiness! Is that too little for the whole of a man’s life?",
      cite: "Fyodor Dostoevsky, White Nights, translated by Constance Garnett"
    },
    {
      text: "Midway upon the journey of our life I found myself within a forest dark, for the straightforward pathway had been lost.",
      cite: "Dante Alighieri, Inferno, translated by Henry Wadsworth Longfellow"
    },
    {
      text: "All hope abandon, ye who enter in!",
      cite: "Dante Alighieri, Inferno, translated by Henry Wadsworth Longfellow"
    },
    {
      text: "To run o’er better waters hoists its sail the little vessel of my genius now, that leaves behind itself a sea so cruel.",
      cite: "Dante Alighieri, Purgatorio, translated by Henry Wadsworth Longfellow"
    },
    {
      text: "The interpretation of dreams is the via regia to a knowledge of the unconscious in the psychic life.",
      cite: "Sigmund Freud, The Interpretation of Dreams, translated by A. A. Brill"
    },
    {
      text: "I am not a man, I am dynamite.",
      cite: "Friedrich Nietzsche, Ecce Homo, translated by Anthony M. Ludovici"
    },
    {
      text: "I refuse to be a saint; I would rather be a clown.",
      cite: "Friedrich Nietzsche, Ecce Homo, translated by Anthony M. Ludovici"
    },
    {
      text: "He who fights with monsters should be careful lest he thereby become a monster. And if thou gaze long into an abyss, the abyss will also gaze into thee.",
      cite: "Friedrich Nietzsche, Beyond Good and Evil, translated by Helen Zimmern"
    },
    {
      text: "Facts are the air of science. Without them the man of science can never rise.",
      cite: "Ivan Pavlov, bequest to students, 1936"
    },
    {
      text: "Education is what survives when what has been learned has been forgotten.",
      cite: "B. F. Skinner, New Scientist, 21 May 1964"
    }
  ];

  var reduce = false;
  try {
    reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {}

  var observer = null;
  if (!reduce && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-in", entry.isIntersecting && entry.intersectionRatio >= 0.45);
      });
    }, { threshold: [0, 0.45, 0.75] });
  }

  function passage(line) {
    var block = document.createElement("blockquote");
    block.className = "passage";
    var words = document.createElement("p");
    words.textContent = line.text;
    var cite = document.createElement("cite");
    cite.textContent = line.cite;
    block.appendChild(words);
    block.appendChild(cite);
    if (reduce) block.classList.add("is-in");
    else if (observer) observer.observe(block);
    else block.classList.add("is-in");
    return block;
  }

  var slots = document.querySelectorAll("[data-passage]");
  for (var i = 0; i < slots.length && i < lines.length; i++) {
    slots[i].replaceWith(passage(lines[i]));
  }
})();
