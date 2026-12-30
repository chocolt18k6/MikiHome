'use strict';
// The main thread shares one WebGL context with the room. Only geometry
// is built here. Transfer its arrays once, never clone a finished photo.
importScripts(
  '../core/geometry.js',
  'locations/travel-scenes.js',
  'locations/travel-city.js',
  'locations/travel-parks.js',
  'locations/travel-venues.js',
  'locations/travel-coast.js',
  'locations/travel-streets.js',
  'locations/travel-gardens.js',
  'locations/travel-events.js',
  'locations/travel-dayoff.js',
  'locations/travel-excursions.js'
);
self.onmessage=({data:{shot,key}})=>{
  const scene=Apt.tripScene(shot),{mesh}=scene;
  scene.mesh={data:new Float32Array(mesh.data),indices:new Uint32Array(mesh.indices)};
  scene.key=key;
  self.postMessage(scene,[scene.mesh.data.buffer,scene.mesh.indices.buffer]);
};
