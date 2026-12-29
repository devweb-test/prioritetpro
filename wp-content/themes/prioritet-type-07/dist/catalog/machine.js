import {createScene} from "./scene.js"
import {connectPreview} from "./navigation.js"
import {storyRenderer} from "./story.js"
import {createProfile} from "./profile.js"
import {initSelection} from "./selection.js"

const root = document.querySelector('.machine-page')
const profile = createProfile(root, storyRenderer(root, results))
const scene = createScene(root, profile)
const navigation = connectPreview(root, results, scene, profile)
initSelection(navigation,results)
navigation.start()
