<template>
  <div class="print:hidden">
    <hr class="border-gray-200">
    <footer class="p-4">
      <div class="flex items-center justify-between">
        <div class="text-sm">
          <span>© 2025 </span>
          <span
            v-for="(contributor, index) in contributors"
            :key="contributor.githubHandle"
          >
            <a
              :href="'https://github.com/' + contributor.githubHandle"
              class="hover:text-purple-800"
              target="_blank"
              rel="noopener noreferrer"
            >{{ contributor.name }}</a>
            <span>{{ index != contributors.length - 1 ? ', ' : '' }}</span>
          </span>
        </div>
        <a
          class="hover:text-purple-800"
          href="https://github.com/lost-university"
        >
          <font-awesome-icon
            :icon="['fab', 'github']"
            size="2x"
          />
        </a>
      </div>
      <br />
      <div class="flex items-center space-x-8">
        <span>Partner:</span>
        <a href="https://www.open-ost.ch">
          <img class="h-8" src="/open-ost.png?url" />
        </a>
        <a href="https://www.studentenportal.ch">
          <img class="h-8" src="/studentenportal.png?url" />
        </a>
      </div>
    </footer>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { Contributor } from "../helpers/types";

export default defineComponent({
  name: 'PageFooter',
  props: {
    contributors: {
      type: Array<Contributor>,
      default: () => [
        { name: "Jeremy Stucki", githubHandle: "jeremystucki" },
        { name: "Gregor Stuber", githubHandle: "unkelhoebbi" },
        { name: "Joshua Hürzeler", githubHandle: "joshuabeny1999" },
        { name: "Mathias Fischler", githubHandle: "Mafii" },
        { name: "Luzia Kündig", githubHandle: "lzkndg" },
        { name: "Stefanie Jäger", githubHandle: "StefanieJaeger" },
        { name: "Vina Zahnd", githubHandle: "Venyla" },
        { name: "Linus Flury", githubHandle: "CHLinusch" },
        { name: "Marco Schneider", githubHandle: "marcoschneider" },
        { name: "Jan Untersander", githubHandle: "Untersander" },
        { name: "Laura Thoma", githubHandle: "captainwuushuu" },
        { name: "Jannis Tschan", githubHandle: "TheJanzap" },
        { name: "Matteo Mahler", githubHandle: "Matti3939" },
        { name: "Leo Oetterli", githubHandle: "pheonix8" },
        { name: "Martin Arendar", githubHandle: "arenmar" },
        { name: "Simon Ott", githubHandle: "simonott1" },
        { name: "Roman Weber", githubHandle: "Janooski" },
        { name: "Georgiy Shevoroshkin", githubHandle: "omega-800" }
      ],
    },
  },
});
</script>
