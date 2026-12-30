## 剧场开场 {#opening}

```yaml
type: when
condition: 'form == "xiaoyun"'
```

@小云
欢迎来到 2020 年 10 月的小剧场！这一幕不是写死的旁白，而是由 ADV.JS 的 Markdown 剧本实时驱动的。

```yaml
type: when
condition: 'form != "xiaoyun" && routeChoice == "sky"'
```

@云游君
刚才你从剧场上空跳了过去，想看看山那边的风。这一幕改由真正的 ADV.JS 运行时接管——来试试可以随时读档的分支吧。

```yaml
type: when
condition: 'form != "xiaoyun" && routeChoice == "path"'
```

@云游君
刚才你沿着小路走了过来。原来不跳，也能写出另一条线——现在走进剧场，让 ADV.JS 接管这一幕对白。

```yaml
type: when
condition: 'form != "xiaoyun" && routeChoice == ""'
```

@云游君
欢迎来到 2020 年 10 月的小剧场。现在脚下的 3D 舞台还在后台运行，眼前这段对白，已经交给按需加载的 ADV.JS 运行时啦。

## 分岔口 {#fork}

> 剧本正停在一个分岔口。你可以试着拨动身后的 3D 舞台，或者重看 2015 年那晚。

- [重看 2015 · 试一次可以读档的选择](#what-if)

  ```yaml
  id: parallel-2015
  actions:
    - type: journey/cue
      cue: spark
  ```

- [拨动舞台：切换为「天空」分支](#stage-sky)

  ```yaml
  id: stage-sky
  actions:
    - type: journey/cue
      cue: sky
  ```

- [拨动舞台：切换为「小路」分支](#stage-path)

  ```yaml
  id: stage-path
  actions:
    - type: journey/cue
      cue: path
  ```

- [给小云别上 ADV.JS 发卡](#stage-pin)

  ```yaml
  id: stage-pin
  when: hasXiaoyun == true
  actions:
    - type: journey/cue
      cue: adv-pin
  ```

- [收起剧本，继续赶路](#leave)

  ```yaml
  id: leave
  ```

## 2015 平行线 {#what-if}

> 宾馆外天快亮了。人生不会像 ADV 一样可以存档读档——但在 ADV.JS 里，可以试试另一条线。

- [如果明天继续去体检…](#another-me)

  ```yaml
  id: go-physical
  actions:
    - type: variables/set
      key: revisited
      value: true
  ```

- [还是留下来写代码](#fork)

  ```yaml
  id: stay-again
  ```

## 另一条线 {#another-me}

@云游君
从上海民航医院走出来的另一个我，会不会在某个夏天，对着别人发来的网页小空调按一下开关？

> 你随时可以点上方「回到分岔口」；如果先手动存过档，这个按钮会变成「读档」。

- [回到分岔口](#fork)

  ```yaml
  id: back-to-fork
  ```

- [收起剧本，继续赶路](#leave)

  ```yaml
  id: leave-from-parallel
  ```

## 天空分支 {#stage-sky}

@云游君
看身后——剧场里的箭头已经切到了「天空」。剧本动作通过自定义插件回调了 3D 场景。

- [再试一个分支](#fork)

  ```yaml
  id: sky-back
  ```

- [收起剧本，继续赶路](#leave)

  ```yaml
  id: sky-leave
  ```

## 小路分支 {#stage-path}

@云游君
看身后——剧场里的箭头已经切到了「小路」。跳与不跳，都能在这里重新拨动。

- [再试一个分支](#fork)

  ```yaml
  id: path-back
  ```

- [收起剧本，继续赶路](#leave)

  ```yaml
  id: path-leave
  ```

## ADV.JS 发卡 {#stage-pin}

@小云
咔哒——发卡换成了 ADV.JS 的标志。这也是由剧本条件与插件动作一起触发的。

- [再试一个分支](#fork)

  ```yaml
  id: pin-back
  ```

- [收起剧本，继续赶路](#leave)

  ```yaml
  id: pin-leave
  ```

## 落幕 {#leave}

```yaml
type: end
```
