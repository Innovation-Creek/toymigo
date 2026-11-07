// Metro resolves image imports to an asset reference.
declare module '*.png' {
  const source: import('react-native').ImageSourcePropType;
  export default source;
}
