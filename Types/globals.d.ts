// types/global.d.ts
declare module "*.css" {
  const content: { [className: string]: string };
  export default content;
}

// If you're using other file types
declare module "*.scss" {
  const content: { [className: string]: string };
  export default content;
}

declare module "*.sass" {
  const content: { [className: string]: string };
  export default content;
}

declare module "*.less" {
  const content: { [className: string]: string };
  export default content;
}

// Your global declarations
