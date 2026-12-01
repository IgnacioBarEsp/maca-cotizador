package com.residencia.maca.prices

import android.view.KeyEvent
import android.view.View
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class PriceScaleKeysModule : Module() {
  private val watched = mutableMapOf<Int, WeakReference<View>>()

  override fun definition() = ModuleDefinition {
    Name("MacaPriceScaleKeys")
    Events("onArrow")

    AsyncFunction("watch") { tag: Int, focus: Boolean ->
      val view = appContext.findView<View>(tag) ?: return@AsyncFunction
      watched[tag] = WeakReference(view)
      view.setOnKeyListener { _, keyCode, event ->
        val arrow = when (keyCode) {
          KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"
          KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown"
          KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight"
          KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"
          else -> null
        }
        if (arrow == null || !event.hasNoModifiers()) {
          false
        } else {
          if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount == 0) {
            sendEvent("onArrow", mapOf("tag" to tag, "key" to arrow))
          }
          true
        }
      }
      if (focus) view.requestFocus()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("unwatch") { tag: Int ->
      watched.remove(tag)?.get()?.setOnKeyListener(null)
    }.runOnQueue(Queues.MAIN)
  }
}
