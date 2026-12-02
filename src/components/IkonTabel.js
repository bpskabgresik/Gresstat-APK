import { Image } from 'expo-image';

const icons = {
  people: require('../../assets/katalog/people.svg'),
  chart: require('../../assets/katalog/chart.svg'),
  leaf: require('../../assets/katalog/leaf.svg'),
  grid: require('../../assets/katalog/grid.svg'),
  next: require('../../assets/katalog/next.svg'),
  down: require('../../assets/katalog/down.svg'),
  up: require('../../assets/katalog/up.svg'),
  search: require('../../assets/katalog/search.svg'),
  download: require('../../assets/katalog/download.svg'),
  copy: require('../../assets/katalog/copy.svg'),
  share: require('../../assets/katalog/share.svg'),
};
export default function IkonTabel({ name, color = '#31536B', size = 20 }) {
  return <Image accessible={false} source={icons[name]} tintColor={color} style={{width:size,height:size}} contentFit="contain" />;
}
