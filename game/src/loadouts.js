// Original, interchangeable tailoring and weapon silhouettes. Cosmetics never change frame data.
const suit=(name,cut,body,cloth,metal,head='open')=>({name,cut,body,cloth,metal,head});
export const COSTUMES={
  ember:[suit('Kiln Runner','vest','#b92f28','#e95029','#e8a347'),suit('Ash Ronin','robe','#7c243c','#dc4933','#e2c58b','ronin'),suit('Furnace Sentinel','armor','#273f68','#bc3027','#e8bd65','visor'),suit('Desert Nomad','cape','#a63e2f','#eb9b42','#83d7d3','hood'),suit('Forge Captain','coat','#283d63','#d63c37','#e1b254','captain'),suit('Crimson Festival','ceremony','#c12e3d','#352a5e','#f1c66e','crown')],
  coil:[suit('Arc Keeper','robe','#087d93','#124575','#e5c47d','crest'),suit('Storm Shogun','samurai','#105770','#1bc5d0','#c8e6db','horns'),suit('Jade Alchemist','coat','#087966','#183f5b','#e0b45e'),suit('Tidal Ranger','cape','#134568','#08a99f','#c1d8d7','hood'),suit('Temple Sentinel','armor','#e5d6af','#146177','#d1a14f','visor'),suit('Astral Weaver','ceremony','#273568','#0f9dba','#dfbbed','crown')],
  brine:[suit('Salvage Giant','armor','#c88a31','#28445b','#edbe6b','cap'),suit('Dread Admiral','coat','#233656','#b72b43','#f0c477','admiral'),suit('Abyss Diver','diver','#24616b','#203752','#b9d5d3','diver'),suit('Glacier Warden','fur','#285b83','#d7e7ed','#bcddf0','cap'),suit('Dockyard Brawler','vest','#8d3839','#293852','#d5aa65'),suit('Golden Corsair','pirate','#7d2440','#25425e','#f6c966','pirate')],
  luma:[suit('Night Heron','cape','#57347c','#312857','#dbbfe9','feather'),suit('Prism Dancer','robe','#912d69','#323b8f','#e8d6a1','crown'),suit('Velvet Duelist','coat','#53365e','#912d58','#dbb875','captain'),suit('Moon Kitsune','ceremony','#ddd9ec','#9c2c52','#ebbb69','fox'),suit('Signal Wraith','cape','#294166','#5e358e','#75e4e5','hood'),suit('Imperial Falcon','armor','#343b71','#8f3ca3','#dfc16f','winged')]
};
export const WEAPONS={
  ember:[{id:'gauntlets',name:'Furnace Gauntlets'},{id:'saber',name:'Cinder Saber'},{id:'warpick',name:'Kiln Warpick'}],
  coil:[{id:'glaive',name:'Crescent Glaive'},{id:'trident',name:'Tide Trident'},{id:'staff',name:'Stormwheel Staff'}],
  brine:[{id:'anchor',name:'Salvage Anchor'},{id:'hammer',name:'Boiler Hammer'},{id:'axe',name:'Dreadnought Axe'}],
  luma:[{id:'sickles',name:'Twin Moon Sickles'},{id:'fans',name:'Prism War Fans'},{id:'rapier',name:'Signal Rapier'}]
};
export function costumeFor(f){const items=COSTUMES[f.spec.id]||COSTUMES.ember;return items[f.costume]||items[0];}
export function weaponFor(f){const items=WEAPONS[f.spec.id]||WEAPONS.ember;return items[f.weapon]||items[0];}
export function dressFighter(f){const costume=costumeFor(f);return {...f,spec:{...f.spec,color:costume.body,shade:costume.cloth},outfit:costume};}
