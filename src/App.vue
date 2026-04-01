<template>
  <Toaster
    position="top-center"
    rich-colors
    class="z-9999 opacity-95"
    :duration="1500" />

  <RouterView />
</template>

<script setup lang="ts">
  import { RouterView } from "vue-router";
  import { Toaster } from "vue-sonner";
  import "vue-sonner/style.css";
</script>
